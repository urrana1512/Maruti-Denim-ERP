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
