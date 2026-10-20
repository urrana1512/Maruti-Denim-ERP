const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { resolveModels, getSuperAdminModels, getTenantModels } = require('../config/connectionManager');
const { JWT_SECRET } = require('../middleware/authMiddleware');
const {
  sendVerificationOtpEmail,
  sendPasswordResetOtpEmail,
  sendRegistrationPendingEmail,
  sendPasswordChangedAlertEmail
} = require('../services/emailService');

const HMAC_SECRET = process.env.OTP_SECRET || 'change_this_otp_secret_in_env';

/**
 * Hash OTP using HMAC-SHA256
 */
const hashOtp = (otpCode) => {
  return crypto.createHmac('sha256', HMAC_SECRET).update(String(otpCode).trim()).digest('hex');
};

/**
 * Mask Email for UI Display (e.g. u****@gmail.com)
 */
const maskEmail = (emailStr) => {
  if (!emailStr || !emailStr.includes('@')) return 'u****@gmail.com';
  const [local, domain] = emailStr.split('@');
  const maskedLocal = local.length > 2 ? `${local[0]}****${local[local.length - 1]}` : `${local[0]}****`;
  return `${maskedLocal}@${domain}`;
};

/**
 * Safe Time Helper for Date objects or ISO strings (Firebase RTDB compatibility)
 */
const toTime = (val) => {
  if (!val) return 0;
  if (typeof val.getTime === 'function') return val.getTime();
  const parsed = new Date(val).getTime();
  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Enforce Password Strength Rules
 */
const validatePasswordStrength = (pwd) => {
  if (!pwd || pwd.length < 10) {
    return 'Password must be at least 10 characters long.';
  }
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd);

  if (!hasUpper || !hasLower || !hasNumber || !hasSymbol) {
    return 'Password must contain uppercase, lowercase, numbers, and special symbols.';
  }
  return null;
};

/**
 * Generate Main Auth Token
 */
const generateToken = (id, companyCode = 'maruti_nandan', tokenVersion = 0) => {
  return jwt.sign({ id, companyCode, tokenVersion }, JWT_SECRET, { expiresIn: '7d' });
};

/**
 * Flow-Specific Helper Tokens (15m expiry)
 */
const generateFlowToken = (payload, expiresIn = '15m') => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
};

const verifyFlowToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

/**
 * Send Session Token Response
 */
const sendTokenResponse = async (user, companyCode, statusCode, res, message = 'Authenticated successfully') => {
  const code = companyCode || user.companyCode || 'maruti_nandan';
  const token = generateToken(user._id, code, user.tokenVersion || 0);

  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  };

  const { Company } = getSuperAdminModels();
  const cCode = String(code).toLowerCase().trim();
  let companyObj = null;

  try {
    let activeCompanies = await Company.find({ status: 'ACTIVE' });
    if (activeCompanies && activeCompanies.length > 0) {
      const found = activeCompanies.find(c => {
        const itemCode = String(c.code).toLowerCase().trim();
        return itemCode === cCode || itemCode.replace(/_/g, '') === cCode.replace(/_/g, '');
      });
      if (found) {
        companyObj = {
          code: found.code,
          name: found.name,
          shortCode: found.shortCode || found.code,
          address: found.address,
          gstNo: found.gstNo,
          logoUrl: found.logoUrl
        };
      }
    }
  } catch (e) {}

  if (!companyObj) {
    const defaultCatalog = {
      maruti_nandan: {
        code: 'MARUTI_NANDAN',
        name: 'MARUTI NANDAN DENIM PVT LTD',
        shortCode: 'MND',
        logoUrl: '/Maruti%20denim%20logo.png'
      },
      shri_ram: {
        code: 'SHRI_RAM_COT_FAB',
        name: 'SHRI RAM COT FAB',
        shortCode: 'SRCF',
        logoUrl: '/Shri%20Ram%20logo.png'
      },
      balaji_polycot: {
        code: 'BALAJI_POLYCOT',
        name: 'BALAJI POLYCOT PVT. LTD.',
        shortCode: 'BPPL',
        logoUrl: '/balaji%20polycot%20logo.png'
      }
    };
    companyObj = defaultCatalog[cCode] || defaultCatalog.maruti_nandan;
  }

  res
    .status(statusCode)
    .cookie('token', token, cookieOptions)
    .json({
      success: true,
      message,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        department: user.department,
        designation: user.designation,
        roleName: user.roleName || user.role?.name,
        role: user.role,
        permissions: user.role?.permissions || user.permissions || [],
        status: user.status,
        companyCode: code,
        company: companyObj
      }
    });
};

// =========================================================================
// 1. NEW USER REGISTRATION (4-STEP FLOW)
// =========================================================================

// @desc    Registration Step 1: Initiate Registration & Send Email Verification OTP
// @route   POST /api/auth/register/step1-initiate
// @access  Public
exports.registerStep1Initiate = async (req, res) => {
  try {
    const { User, Otp } = resolveModels(req);
    const { name, email, phone, department, designation, appliedRole } = req.body;

    if (!name || !email || !phone || !department || !designation) {
      return res.status(400).json({ success: false, message: 'All registration details are required.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const phoneRegex = /^[0-9+\-\s()]{7,15}$/;
    if (!phoneRegex.test(String(phone).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid phone number.' });
    }

    // Check existing account status in User collection
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      if (['ACTIVE', 'APPROVED'].includes(existingUser.status)) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email address already exists. Please try signing in.'
        });
      }
      if (existingUser.status === 'PENDING_APPROVAL') {
        return res.status(400).json({
          success: false,
          message: 'An account with this email is currently pending Admin approval.'
        });
      }
      if (existingUser.status === 'REJECTED') {
        return res.status(400).json({
          success: false,
          message: 'Registration for this email was previously rejected. Please contact administrator.'
        });
      }
      if (existingUser.status === 'INACTIVE') {
        return res.status(400).json({
          success: false,
          message: 'This account has been deactivated. Please contact administrator.'
        });
      }
    }

    // Check for resend cooldown / rate limits on OTP
    let otpRecord = await Otp.findOne({ email: cleanEmail, purpose: 'REGISTRATION' });
    const now = Date.now();

    if (otpRecord) {
      // Cooldown check (60s minimum)
      if (otpRecord.lastResentAt && (now - toTime(otpRecord.lastResentAt)) < 60 * 1000) {
        const remainingSec = Math.ceil((60 * 1000 - (now - toTime(otpRecord.lastResentAt))) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSec} seconds before requesting a new OTP code.`
        });
      }

      // Hourly cap check (max 5 resends per hour)
      const oneHourAgo = new Date(now - 60 * 60 * 1000);
      if (otpRecord.lastResentAt && toTime(otpRecord.lastResentAt) < toTime(oneHourAgo)) {
        otpRecord.resendCount = 0; // Reset hourly counter
      }

      if (otpRecord.resendCount >= 5) {
        return res.status(429).json({
          success: false,
          message: 'Maximum OTP resends reached for this hour. Please try again later.'
        });
      }
    }

    // Generate 6-digit OTP code using cryptographically secure random source
    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashOtp(rawOtp);
    const expiresAt = new Date(now + 10 * 60 * 1000); // 10 minutes expiry

    const regData = {
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      department: String(department).trim(),
      designation: String(designation).trim(),
      appliedRole: String(appliedRole || 'department_staff').trim()
    };

    if (otpRecord) {
      otpRecord.otpHash = hashedOtp;
      otpRecord.expiresAt = expiresAt;
      otpRecord.attempts = 0;
      otpRecord.resendCount = (otpRecord.resendCount || 0) + 1;
      otpRecord.lastResentAt = new Date();
      otpRecord.lockUntil = null;
      otpRecord.verified = false;
      otpRecord.registrationData = regData;
      await otpRecord.save();
    } else {
      otpRecord = await Otp.create({
        email: cleanEmail,
        otpHash: hashedOtp,
        purpose: 'REGISTRATION',
        expiresAt,
        resendCount: 1,
        lastResentAt: new Date(),
        registrationData: regData
      });
    }

    // Dispatch email
    const mailResult = await sendVerificationOtpEmail(cleanEmail, rawOtp, name);

    if (!mailResult.success) {
      return res.status(mailResult.isHardBounce ? 400 : 500).json({
        success: false,
        message: mailResult.error || "We couldn't send the verification email. Please try again."
      });
    }

    // Issue short-lived registrationToken for Step 2 UI flow
    const registrationToken = generateFlowToken({ email: cleanEmail, step: 1, purpose: 'REGISTRATION' });

    res.status(200).json({
      success: true,
      message: `Verification code sent to ${maskEmail(cleanEmail)}`,
      registrationToken,
      maskedEmail: maskEmail(cleanEmail),
      expiresInSeconds: 600
    });
  } catch (error) {
    console.error('Registration Step 1 error:', error);
    res.status(500).json({ success: false, message: 'Server error initiating registration.', error: error.message });
  }
};

// @desc    Registration Step 2: Verify Email OTP Code
// @route   POST /api/auth/register/step2-verify-otp
// @access  Public
exports.registerStep2VerifyOtp = async (req, res) => {
  try {
    const { Otp } = resolveModels(req);
    const { registrationToken, otp } = req.body;

    if (!registrationToken || !otp) {
      return res.status(400).json({ success: false, message: 'Registration token and 6-digit OTP code are required.' });
    }

    const decoded = verifyFlowToken(registrationToken);
    if (!decoded || decoded.purpose !== 'REGISTRATION' || decoded.step !== 1) {
      return res.status(401).json({ success: false, message: 'Invalid or expired registration session. Please restart registration.' });
    }

    const email = decoded.email;
    const otpRecord = await Otp.findOne({ email, purpose: 'REGISTRATION' });

    if (!otpRecord) {
      return res.status(404).json({ success: false, message: 'No active OTP verification session found.' });
    }

    const now = Date.now();

    // Check account lockout due to failed attempts
    if (otpRecord.lockUntil && toTime(otpRecord.lockUntil) > now) {
      const remainingMins = Math.ceil((toTime(otpRecord.lockUntil) - now) / (60 * 1000));
      return res.status(429).json({
        success: false,
        message: `Too many failed OTP attempts. Verification locked. Try again in ${remainingMins} minutes.`
      });
    }

    // Expiry check
    if (toTime(otpRecord.expiresAt) < now) {
      return res.status(400).json({ success: false, message: 'Verification code has expired. Please request a new OTP.' });
    }

    // Compare HMAC OTP hashes
    const computedHash = hashOtp(otp);
    const isMatch = computedHash === otpRecord.otpHash;

    if (!isMatch) {
      otpRecord.attempts = (otpRecord.attempts || 0) + 1;
      if (otpRecord.attempts >= 5) {
        otpRecord.lockUntil = new Date(now + 15 * 60 * 1000); // 15 minute lock
      }
      await otpRecord.save();

      return res.status(400).json({
        success: false,
        message: `Invalid verification code. Remaining attempts: ${Math.max(0, 5 - otpRecord.attempts)}`
      });
    }

    // Mark as verified
    otpRecord.verified = true;
    otpRecord.verifiedAt = new Date();
    otpRecord.attempts = 0;
    otpRecord.lockUntil = null;
    await otpRecord.save();

    // Issue verified registration token for Step 3 (Create Password)
    const verifiedRegistrationToken = generateFlowToken({ email, step: 2, purpose: 'REGISTRATION_VERIFIED' });

    res.status(200).json({
      success: true,
      message: 'Email address verified successfully!',
      verifiedRegistrationToken
    });
  } catch (error) {
    console.error('Registration Step 2 error:', error);
    res.status(500).json({ success: false, message: 'Server error verifying OTP.', error: error.message });
  }
};

// @desc    Resend Registration OTP
// @route   POST /api/auth/register/resend-otp
// @access  Public
exports.registerResendOtp = async (req, res) => {
  try {
    const { Otp } = resolveModels(req);
    const { registrationToken } = req.body;

    if (!registrationToken) {
      return res.status(400).json({ success: false, message: 'Registration token required.' });
    }

    const decoded = verifyFlowToken(registrationToken);
    if (!decoded || decoded.purpose !== 'REGISTRATION') {
      return res.status(401).json({ success: false, message: 'Registration session expired. Please restart.' });
    }

    const email = decoded.email;
    const otpRecord = await Otp.findOne({ email, purpose: 'REGISTRATION' });

    if (!otpRecord || !otpRecord.registrationData) {
      return res.status(404).json({ success: false, message: 'Registration details not found. Please restart registration.' });
    }

    const now = Date.now();

    // Cooldown check (60s)
    if (otpRecord.lastResentAt && (now - toTime(otpRecord.lastResentAt)) < 60 * 1000) {
      const remainingSec = Math.ceil((60 * 1000 - (now - toTime(otpRecord.lastResentAt))) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${remainingSec} seconds before requesting another code.`
      });
    }

    // Hourly cap check
    const oneHourAgo = new Date(now - 60 * 60 * 1000);
    if (otpRecord.lastResentAt && toTime(otpRecord.lastResentAt) < toTime(oneHourAgo)) {
      otpRecord.resendCount = 0;
    }

    if (otpRecord.resendCount >= 5) {
      return res.status(429).json({
        success: false,
        message: 'Maximum OTP resends reached for this hour. Please try again later.'
      });
    }

    // Generate fresh OTP
    const rawOtp = String(crypto.randomInt(100000, 1000000));
    otpRecord.otpHash = hashOtp(rawOtp);
    otpRecord.expiresAt = new Date(now + 10 * 60 * 1000);
    otpRecord.attempts = 0;
    otpRecord.resendCount = (otpRecord.resendCount || 0) + 1;
    otpRecord.lastResentAt = new Date();
    otpRecord.lockUntil = null;
    otpRecord.verified = false;
    await otpRecord.save();

    const mailResult = await sendVerificationOtpEmail(email, rawOtp, otpRecord.registrationData.name);

    if (!mailResult.success) {
      return res.status(mailResult.isHardBounce ? 400 : 500).json({
        success: false,
        message: mailResult.error || "We couldn't send the verification email. Please try again."
      });
    }

    res.status(200).json({
      success: true,
      message: `A fresh verification code has been sent to ${maskEmail(email)}.`,
      maskedEmail: maskEmail(email),
      expiresInSeconds: 600
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error resending OTP.' });
  }
};

// @desc    Registration Step 3: Create Password & Create Pending User Account
// @route   POST /api/auth/register/step3-create-password
// @access  Public
exports.registerStep3CreatePassword = async (req, res) => {
  try {
    const { User, Role, Otp, AuditLog } = resolveModels(req);
    const { verifiedRegistrationToken, password, confirmPassword } = req.body;

    if (!verifiedRegistrationToken || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'Verified token, password, and confirm password are required.' });
    }

    const decoded = verifyFlowToken(verifiedRegistrationToken);
    if (!decoded || decoded.purpose !== 'REGISTRATION_VERIFIED' || decoded.step !== 2) {
      return res.status(401).json({ success: false, message: 'Email verification token expired or invalid. Please verify email again.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      return res.status(400).json({ success: false, message: pwdErr });
    }

    const email = decoded.email;
    const otpRecord = await Otp.findOne({ email, purpose: 'REGISTRATION', verified: true });

    if (!otpRecord || !otpRecord.registrationData) {
      return res.status(400).json({ success: false, message: 'Verified registration record not found. Please restart.' });
    }

    const { name, phone, department, designation, appliedRole } = otpRecord.registrationData || {};

    // Check if account already created
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'An account with this email address already exists.' });
    }

    // Role assignment matching appliedRole requested during signup
    const requestedCode = appliedRole || 'department_staff';
    let assignedRole = await Role.findOne({ code: requestedCode });
    if (!assignedRole) {
      assignedRole = await Role.findOne({ code: 'department_staff' }) || await Role.findOne({});
    }

    user = await User.create({
      name,
      email,
      phone,
      department,
      designation,
      password, // Pre-save hook hashes with bcrypt
      role: assignedRole?._id,
      roleName: assignedRole?.name || 'Department Staff',
      status: 'PENDING_APPROVAL',
      isEmailVerified: true,
      emailVerifiedAt: new Date()
    });

    // Cleanup OTP record
    await Otp.deleteOne({ _id: otpRecord._id });

    // Send confirmation email
    await sendRegistrationPendingEmail(email, name);

    try {
      await AuditLog.create({
        companyCode: req.companyCode || user.companyCode || 'maruti_nandan',
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.roleName,
        action: 'USER_REGISTERED',
        module: 'AUTH',
        details: { department, designation, emailVerified: true },
        ipAddress: req.ip || req.connection?.remoteAddress
      });
    } catch (auditErr) {
      console.warn('AuditLog creation warning:', auditErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Email verified successfully. Your account is pending Admin approval.',
      userStatus: 'PENDING_APPROVAL'
    });
  } catch (error) {
    console.error('Registration Step 3 error:', error);
    res.status(500).json({ success: false, message: 'Server error completing registration.', error: error.message });
  }
};

// =========================================================================
// 2. LOGIN FLOW
// =========================================================================

// @desc    User Login
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { User, AuditLog } = resolveModels(req);
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail }).select('+password').populate('role');

    // Generic error message for non-existent account or wrong password to prevent user enumeration
    const genericInvalidMsg = 'Invalid email address or password.';

    if (!user) {
      return res.status(401).json({ success: false, message: genericInvalidMsg });
    }

    // Check account lockout
    const now = Date.now();
    if (user.lockUntil && toTime(user.lockUntil) > now) {
      const remainingMins = Math.ceil((toTime(user.lockUntil) - now) / (60 * 1000));
      return res.status(429).json({
        success: false,
        message: `Too many failed login attempts. Try again in ${remainingMins} minutes.`
      });
    }

    // Compare password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(now + 15 * 60 * 1000); // 15 min lock
      }
      await user.save();

      return res.status(401).json({ success: false, message: genericInvalidMsg });
    }

    // Status checks
    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Your email address is not verified. Please complete email verification.'
      });
    }

    if (user.status === 'PENDING_APPROVAL') {
      return res.status(403).json({
        success: false,
        message: "Your account is awaiting Admin approval. You'll be notified once it's active."
      });
    }

    if (user.status === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: 'Your registration was not approved. Contact your administrator for details.'
      });
    }

    if (user.status === 'INACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact your administrator.'
      });
    }

    // Reset failed login counters & record login time
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const companyCode = req.companyCode || user.companyCode || 'maruti_nandan';

    try {
      await AuditLog.create({
        companyCode,
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.roleName,
        action: 'USER_LOGIN',
        module: 'AUTH',
        ipAddress: req.ip || req.connection?.remoteAddress
      });
    } catch (auditErr) {
      console.warn('AuditLog creation warning:', auditErr.message);
    }

    await sendTokenResponse(user, companyCode, 200, res, 'Logged in successfully');
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.', error: error.message });
  }
};

// @desc    Admin Login (Auto-discovers company tenant from admin email)
// @route   POST /api/auth/admin-login
// @access  Public
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Admin email and password are required.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const { Company } = getSuperAdminModels();
    
    // Fetch active companies or default tenants
    let activeCompanies = await Company.find({ status: 'ACTIVE' }).select('code dbName name');
    if (!activeCompanies || activeCompanies.length === 0) {
      activeCompanies = [
        { code: 'maruti_nandan', name: 'MARUTI NANDAN DENIM PVT LTD', dbName: 'maruti_nandan_db' },
        { code: 'shri_ram', name: 'SHRI RAM COT FAB', dbName: 'shri_ram_cot_fab_db' },
        { code: 'balaji_polycot', name: 'BALAJI POLYCOT PVT. LTD.', dbName: 'balaji_polycot_db' }
      ];
    }

    // Build target search list (explicit request company code first, then all active tenants)
    const searchCodes = [];
    if (req.companyCode) searchCodes.push(String(req.companyCode).toLowerCase().trim());
    if (req.body?.companyCode) searchCodes.push(String(req.body.companyCode).toLowerCase().trim());
    
    activeCompanies.forEach((c) => {
      const cCode = String(c.code).toLowerCase().trim();
      if (!searchCodes.includes(cCode)) {
        searchCodes.push(cCode);
      }
    });

    let foundUser = null;
    let foundCompanyCode = null;
    let foundModels = null;

    for (const code of searchCodes) {
      try {
        const models = getTenantModels(code);
        const user = await models.User.findOne({ email: cleanEmail }).select('+password').populate('role');
        if (user) {
          foundUser = user;
          foundCompanyCode = code;
          foundModels = models;
          break;
        }
      } catch (err) {
        console.warn(`[AdminLogin] Search error for tenant ${code}:`, err.message);
      }
    }

    if (!foundUser) {
      return res.status(401).json({ success: false, message: 'Invalid Admin credentials.' });
    }

    const isMatch = await foundUser.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid Admin credentials.' });
    }

    const roleCode = foundUser.role?.code;
    const roleName = foundUser.roleName || foundUser.role?.name;

    if (roleCode !== 'admin' && roleName !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Access denied. Account does not have Admin privileges.' });
    }

    if (foundUser.status !== 'APPROVED' && foundUser.status !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: 'Admin account is not active.' });
    }

    foundUser.lastLoginAt = new Date();
    await foundUser.save();

    try {
      await foundModels.AuditLog.create({
        companyCode: foundCompanyCode || 'maruti_nandan',
        userId: foundUser._id,
        userName: foundUser.name,
        userEmail: foundUser.email,
        userRole: 'Admin',
        action: 'ADMIN_LOGIN',
        module: 'AUTH',
        ipAddress: req.ip || req.connection?.remoteAddress
      });
    } catch (auditErr) {
      console.warn('Admin Login AuditLog creation warning:', auditErr.message);
    }

    await sendTokenResponse(foundUser, foundCompanyCode, 200, res, 'Admin authenticated successfully');
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Server error during Admin login.', error: error.message });
  }
};

// =========================================================================
// 3. FORGOT PASSWORD FLOW (3-STEP)
// =========================================================================

// @desc    Forgot Password Step 1: Request Password Reset OTP
// @route   POST /api/auth/forgot-password/step1-request
// @access  Public
exports.forgotPasswordStep1Request = async (req, res) => {
  try {
    const { User, Otp } = resolveModels(req);
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Please enter your registered email address.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    // Generic success message to prevent user enumeration
    const genericSuccessMsg = 'If this email address is registered, an OTP has been sent.';

    const user = await User.findOne({ email: cleanEmail });

    // Always issue token payload for UI flow consistency, but only dispatch email if user exists & active
    const resetRequestToken = generateFlowToken({ email: cleanEmail, purpose: 'PASSWORD_RESET', step: 1 });

    if (!user || !['APPROVED', 'ACTIVE'].includes(user.status)) {
      return res.status(200).json({
        success: true,
        message: genericSuccessMsg,
        resetRequestToken,
        maskedEmail: maskEmail(cleanEmail)
      });
    }

    // Rate limits on OTP
    let otpRecord = await Otp.findOne({ email: cleanEmail, purpose: 'PASSWORD_RESET' });
    const now = Date.now();

    if (otpRecord) {
      if (otpRecord.lastResentAt && (now - toTime(otpRecord.lastResentAt)) < 60 * 1000) {
        // Cooldown active, return generic success without re-sending
        return res.status(200).json({
          success: true,
          message: genericSuccessMsg,
          resetRequestToken,
          maskedEmail: maskEmail(cleanEmail)
        });
      }
    }

    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashOtp(rawOtp);