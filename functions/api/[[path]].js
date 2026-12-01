function getFirebaseRtdbUrl() {
  return _currentEnv?.FIREBASE_DATABASE_URL || (typeof process !== 'undefined' && process.env?.FIREBASE_DATABASE_URL) || "";
}
function getJwtSecret() {
  return _currentEnv?.JWT_SECRET || (typeof process !== 'undefined' && process.env?.JWT_SECRET) || "change_this_jwt_secret_in_env";
}

const COMPANIES_CATALOG = {
  maruti_nandan: {
    code: 'MARUTI_NANDAN',
    name: 'MARUTI NANDAN DENIM PVT LTD',
    shortCode: 'MND',
    adminEmail: 'admin@marutidenim.com',
    adminName: 'Maruti Nandan Admin',
    logoUrl: '/Maruti%20denim%20logo.png'
  },
  shri_ram: {
    code: 'SHRI_RAM_COT_FAB',
    name: 'SHRI RAM COT FAB',
    shortCode: 'SRCF',
    adminEmail: 'admin@shriramcotfab.com',
    adminName: 'Shri Ram Admin',
    logoUrl: '/Shri%20Ram%20logo.png'
  },
  balaji_polycot: {
    code: 'BALAJI_POLYCOT',
    name: 'BALAJI POLYCOT PVT. LTD.',
    shortCode: 'BPPL',
    adminEmail: 'admin@balajipolycot.com',
    adminName: 'Balaji Polycot Admin',
    logoUrl: '/balaji%20polycot%20logo.png'
  }
};

const ROLE_NAMES_MAP = {
  department_staff: 'Department Staff',
  store_executive: 'Store Executive',
  store_manager: 'Store Manager',
  purchase_manager: 'Purchase Manager',
  security_operator: 'Security / Gate Operator',
  admin: 'Company Admin'
};

const DEFAULT_SYSTEM_ROLES = [
  {
    _id: 'r_admin',
    id: 'r_admin',
    code: 'admin',
    name: 'Company Admin',
    description: 'Full enterprise access & administration ceiling across all operational modules',
    permissions: ['*'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_purchase',
    id: 'r_purchase',
    code: 'purchase_manager',
    name: 'Purchase Manager',
    description: 'Manages vendor & item master, creates, edits & approves gate passes, and views purchase reports',
    permissions: ['dashboard:view', 'gatepass:view', 'gatepass:create', 'gatepass:edit', 'gatepass:delete', 'gatepass:approve', 'gatepass:export', 'inward:view', 'masterdata:view', 'masterdata:create', 'masterdata:edit', 'masterdata:delete', 'reports:view', 'reports:export', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_store',
    id: 'r_store',
    code: 'store_manager',
    name: 'Store Manager',
    description: 'Full control over store inventory, material inward receipts, gate pass verification & returnable pass closing',
    permissions: ['dashboard:view', 'gatepass:view', 'gatepass:create', 'gatepass:edit', 'gatepass:approve', 'gatepass:close', 'gatepass:export', 'inward:view', 'inward:create', 'inward:edit', 'inward:delete', 'masterdata:view', 'masterdata:create', 'masterdata:edit', 'reports:view', 'reports:export', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_store_exec',
    id: 'r_store_exec',
    code: 'store_executive',
    name: 'Store Executive',
    description: 'Processes day-to-day material inward receipts, GRN entries & tracks pending pass statuses',
    permissions: ['dashboard:view', 'gatepass:view', 'inward:view', 'inward:create', 'inward:edit', 'masterdata:view', 'reports:view', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_security',
    id: 'r_security',
    code: 'security_operator',
    name: 'Security / Gate Operator',
    description: 'Main gate entry/exit verification, driver & vehicle checks, pass validation & gate entry logs',
    permissions: ['dashboard:view', 'gatepass:view', 'gatepass:close', 'inward:view', 'inward:create', 'reports:view', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_staff',
    id: 'r_staff',
    code: 'department_staff',
    name: 'Department Staff',
    description: 'Creates and tracks returnable & non-returnable gate pass requests for department materials',
    permissions: ['dashboard:view', 'gatepass:view', 'gatepass:create', 'gatepass:edit', 'masterdata:view', 'reports:view', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_qc',
    id: 'r_qc',
    code: 'qc_manager',
    name: 'Quality Control Manager',
    description: 'Inspects incoming raw material, verifies material inward receipts & generates quality audit reports',
    permissions: ['dashboard:view', 'gatepass:view', 'inward:view', 'inward:edit', 'masterdata:view', 'reports:view', 'reports:export', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  },
  {
    _id: 'r_auditor',
    id: 'r_auditor',
    code: 'auditor',
    name: 'Auditor / Management Inspector',
    description: 'Read-only oversight across gate passes, inward entries, audit logs & MIS export reports',
    permissions: ['dashboard:view', 'gatepass:view', 'gatepass:export', 'inward:view', 'masterdata:view', 'user_management:view', 'rbac:view', 'reports:view', 'reports:export', 'audit:view', 'notifications:view'],
    status: 'ACTIVE',
    isSystemRole: true
  }
];

function base64UrlEncode(str) {
  return btoa(str).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return atob(base64);
}

async function signJwt(payload, secret = getJwtSecret(), expiresInSec = 7 * 24 * 3600) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const exp = Math.floor(Date.now() / 1000) + expiresInSec;
  const fullPayload = { ...payload, iat: Math.floor(Date.now() / 1000), exp };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(dataToSign));
  const encodedSignature = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));

  return `${dataToSign}.${encodedSignature}`;
}

async function verifyJwt(token, secret = getJwtSecret()) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const dataToSign = `${headerB64}.${payloadB64}`;

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBin = Uint8Array.from(atob(sigB64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const isValid = await crypto.subtle.verify('HMAC', key, sigBin, enc.encode(dataToSign));
    if (!isValid) return null;

    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

let _currentEnv = {};
let _cachedFbToken = null;
let _cachedFbTokenExpiry = 0;

function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function strToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  return bufferToBase64Url(bytes);
}

async function getFirebaseAccessToken() {
  try {
    if (_cachedFbToken && Date.now() < _cachedFbTokenExpiry - 60000) {
      return _cachedFbToken;
    }

    const rawSa =
      _currentEnv?.FIREBASE_SERVICE_ACCOUNT_JSON ||
      (typeof process !== 'undefined' && process.env?.FIREBASE_SERVICE_ACCOUNT_JSON);

    if (!rawSa) return null;

    const sa = typeof rawSa === 'string' ? JSON.parse(rawSa) : rawSa;
    if (!sa?.private_key || !sa?.client_email) return null;

    const pem = sa.private_key
      .replace(/-----BEGIN PRIVATE KEY-----/g, '')
      .replace(/-----END PRIVATE KEY-----/g, '')
      .replace(/\\n/g, '')
      .replace(/\s+/g, '');

    const binStr = atob(pem);
    const binaryDer = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      binaryDer[i] = binStr.charCodeAt(i);
    }

    const cryptoKey = await crypto.subtle.importKey(
      'pkcs8',
      binaryDer.buffer,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const now = Math.floor(Date.now() / 1000);
    const header = { alg: 'RS256', typ: 'JWT' };
    const payload = {
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now
    };

    const unsigned = `${strToBase64Url(JSON.stringify(header))}.${strToBase64Url(JSON.stringify(payload))}`;
    const sigBuffer = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      new TextEncoder().encode(unsigned)
    );

    const assertion = `${unsigned}.${bufferToBase64Url(sigBuffer)}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      })
    });

    if (!tokenRes.ok) {
      console.warn('OAuth token exchange failed:', tokenRes.status);
      return null;
    }

    const tokenData = await tokenRes.json();
    if (tokenData.access_token) {
      _cachedFbToken = tokenData.access_token;
      _cachedFbTokenExpiry = Date.now() + (Number(tokenData.expires_in || 3600) * 1000);
      return _cachedFbToken;
    }
    return null;
  } catch (err) {
    console.warn('Firebase access token error:', err?.message || err);
    return null;
  }
}

async function buildFirebaseUrl(path) {
  const token = await getFirebaseAccessToken();
  const baseUrl = getFirebaseRtdbUrl();
  const base = `${baseUrl}/${path}.json`;
  return token ? `${base}?access_token=${encodeURIComponent(token)}` : base;
}

async function getFirebaseData(path) {
  try {
    const url = await buildFirebaseUrl(path);
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function setFirebaseData(path, data) {
  try {
    const url = await buildFirebaseUrl(path);
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function deleteFirebaseData(path) {
  try {
    const url = await buildFirebaseUrl(path);
    const res = await fetch(url, { method: 'DELETE' });
    return res.ok;
  } catch (e) {
    return false;
  }
}

async function recordAuditLog(tenantKey, { action, module, description, target, user, details = {} }) {
  try {
    const logId = 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const logEntry = {
      _id: logId,
      id: logId,
      action: action || 'OPERATIONAL_EVENT',
      module: module || 'SYSTEM',
      description: description || '',
      target: target || '',
      actor: user || 'System',
      user: user || 'System',
      actorRole: 'Operations Staff',
      timestamp: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      details
    };
    await setFirebaseData(`companies/${tenantKey}/audit_logs/${logId}`, logEntry);
  } catch (err) {
    console.warn('Failed to record audit log:', err);
  }
}

async function recordNotification(tenantKey, { title, message, type, category, priority, actionUrl }) {
  try {
    const notifId = 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const notifEntry = {
      _id: notifId,
      id: notifId,
      title: title || 'System Alert',
      message: message || '',
      type: type || 'SYSTEM_INFO',
      category: category || 'GENERAL',
      priority: priority || 'MEDIUM',
      isRead: false,
      read: false,
      actionUrl: actionUrl || '',
      createdAt: new Date().toISOString(),
      timestamp: new Date().toISOString()
    };
    await setFirebaseData(`companies/${tenantKey}/notifications/${notifId}`, notifEntry);
  } catch (err) {
    console.warn('Failed to record notification:', err);
  }
}

function maskEmail(emailStr) {
  if (!emailStr || !emailStr.includes('@')) return 'u****@gmail.com';
  const [local, domain] = emailStr.split('@');
  const maskedLocal = local.length > 2 ? `${local.slice(0, 2)}****` : `${local[0]}****`;
  return `${maskedLocal}@${domain}`;
}

async function hashOtp(otpCode) {
  try {
    const secret = _currentEnv?.OTP_SECRET || (typeof process !== 'undefined' && process.env?.OTP_SECRET) || 'change_this_otp_secret_in_env';
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, enc.encode(String(otpCode).trim()));
    return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return null;
  }
}

function resolveTenantKey(companyCode) {
  if (!companyCode) return 'maruti_nandan';
  const c = String(companyCode).toLowerCase().trim();
  if (c.includes('ram') || c.includes('shri') || c === 'shri_ram_cot_fab') return 'shri_ram';
  if (c.includes('balaji') || c.includes('poly') || c === 'balaji_polycot') return 'balaji_polycot';
  return 'maruti_nandan';
}

function renderDetailCard(title, rows) {
  const rowHtml = rows.map(([label, value, isHighlighted, isDanger]) => `
    <tr style="border-bottom: 1px solid #EBEFF2;">
      <td style="padding: 10px 16px; font-weight: 500; color: #6B7280; width: 38%;">${label}</td>
      <td style="padding: 10px 16px; color: ${isDanger ? '#DC2626' : (isHighlighted ? '#111827' : '#374151')}; font-weight: ${isHighlighted || isDanger ? '600' : '400'};">${value || '-'}</td>
    </tr>
  `).join('');

  return `
    <div style="border: 1px solid #EBEFF2; border-radius: 6px; overflow: hidden; margin: 0 0 24px 0; background-color: #FFFFFF;">
      ${title ? `<div style="background-color: #F9FAFB; padding: 10px 16px; border-bottom: 1px solid #EBEFF2; font-size: 12px; font-weight: 600; color: #111827; letter-spacing: 0.3px; text-transform: uppercase;">${title}</div>` : ''}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size: 13px; color: #111827; border-collapse: collapse;">
        ${rowHtml}
      </table>
    </div>
  `;
}

function renderMasterEmailTemplate({ companyName, logoUrl, badge, badgeType = 'info', title, subtitle, contentHtml, ctaLink, ctaText }) {
  const currentYear = new Date().getFullYear();

  const ACCENT_MAP = {
    success: { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
    warning: { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
    danger:  { color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
    info:    { color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' }
  };

  const accent = ACCENT_MAP[badgeType] || ACCENT_MAP.info;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F6F8FA; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F6F8FA; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border: 1px solid #EBEFF2; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);">
          
          <!-- Header (Left-aligned Company Logo & Subtitle) -->
          <tr>
            <td style="padding: 24px 32px 20px 32px; background-color: #FFFFFF; border-bottom: 1px solid #EBEFF2;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    ${logoUrl ? `<img src="${logoUrl}" alt="${companyName}" style="height: 38px; width: auto; max-width: 180px; display: block; border: 0;" />` : `<div style="font-size: 16px; font-weight: 700; color: #111827; letter-spacing: -0.2px;">${companyName}</div>`}
                  </td>
                  <td align="right" style="vertical-align: middle; font-size: 11px; font-weight: 600; color: #6B7280; letter-spacing: 0.5px; text-transform: uppercase;">
                    ${companyName}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body Content -->
          <tr>
            <td style="padding: 32px; background-color: #FFFFFF; text-align: left;">
              
              ${badge ? `
              <div style="margin-bottom: 16px;">
                <span style="display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; color: ${accent.color}; background-color: ${accent.bg}; border: 1px solid ${accent.border};">
                  ${badge}
                </span>
              </div>
              ` : ''}

              <h1 style="font-size: 20px; font-weight: 700; color: #111827; line-height: 1.3; margin: 0 0 8px 0; letter-spacing: -0.3px;">
                ${title}
              </h1>

              ${subtitle ? `
              <p style="font-size: 14px; color: #6B7280; line-height: 1.5; margin: 0 0 24px 0;">
                ${subtitle}
              </p>
              ` : '<div style="margin-bottom: 24px;"></div>'}

              <div style="font-size: 14px; line-height: 1.6; color: #111827;">
                ${contentHtml}
              </div>

              ${ctaLink ? `
              <div style="margin-top: 28px; text-align: left;">
                <a href="${ctaLink}" target="_blank" style="display: inline-block; background-color: #111827; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 24px; border-radius: 6px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                  ${ctaText || 'Access Portal'}
                </a>
              </div>
              ` : ''}

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #FAFAFA; padding: 24px 32px; border-top: 1px solid #EBEFF2; text-align: left;">
              <p style="font-size: 12px; font-weight: 600; color: #111827; margin: 0 0 6px 0;">
                ${companyName}
              </p>
              <p style="font-size: 11px; color: #6B7280; margin: 0 0 10px 0; line-height: 1.5;">
                This is an automated operational system email. Please do not reply directly to this notification.
              </p>
              <p style="font-size: 11px; color: #9CA3AF; margin: 0; line-height: 1.4;">
                &copy; ${currentYear} ${companyName}. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

async function sendLiveEmail({ to, subject, name, rawOtp, emailType, user, purpose, companyCode }, env = {}) {
  const compKey = resolveTenantKey(companyCode || user?.companyCode);
  const companyObj = COMPANIES_CATALOG[compKey] || COMPANIES_CATALOG['maruti_nandan'];
  const companyName = companyObj.name || 'MARUTI NANDAN DENIM PVT LTD';
  const logoUrl = companyObj.logoUrl ? `https://maruti-denim.pages.dev${companyObj.logoUrl}` : null;

  let mailSubject = subject;
  let htmlBody = '';

  if (emailType === 'ADMIN_REGISTRATION_ALERT') {
    mailSubject = mailSubject || `New Registration Pending Approval — ${user?.name || name || 'Employee'}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        A new employee has completed portal registration and is waiting for your review and access assignment for <strong>${companyName}</strong>.
      </p>

      ${renderDetailCard('Applicant Information', [
        ['Full Name', targetUser.name || name || 'Employee', true],
        ['Email Address', to],
        ['Phone Number', targetUser.phone || 'Not provided'],
        ['Department', targetUser.department || 'Operations'],
        ['Designation', targetUser.designation || 'Staff'],
        ['Requested Role', targetUser.roleName || 'Department Staff', true],
        ['Status', 'Pending Approval', false, false]
      ])}
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'ACTION REQUIRED',
      badgeType: 'info',
      title: 'New Registration Pending Approval',
      subtitle: `Employee registration request for ${targetUser.name || name || 'Employee'}.`,
      contentHtml,
      ctaLink: 'https://maruti-denim.pages.dev/admin',
      ctaText: 'Review Registration'
    });

  } else if (emailType === 'PENDING_APPROVAL') {
    mailSubject = mailSubject || `Registration Received — ${companyName}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Employee'}, your account registration for <strong>${companyName}</strong> has been received and verified. Your profile is now in queue for administrator review.
      </p>

      ${renderDetailCard('Registration Details', [
        ['Full Name', targetUser.name || name || 'Employee', true],
        ['Registered Email', to],
        ['Department', targetUser.department || 'Operations'],
        ['Designation', targetUser.designation || 'Staff'],
        ['Requested Role', targetUser.roleName || 'Department Staff', true],
        ['Account Status', 'Pending Approval', false, false]
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        You will receive a follow-up notification once an administrator reviews your account and provisions system access.
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'PENDING REVIEW',
      badgeType: 'warning',
      title: 'We\'ve Received Your Registration',
      subtitle: 'Your email is verified and your profile is pending admin approval.',
      contentHtml
    });

  } else if (emailType === 'ACCOUNT_APPROVED') {
    mailSubject = mailSubject || `Your account has been approved — Welcome to ${companyName}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Employee'}, your employee account for <strong>${companyName}</strong> has been approved. You now have full access to the Gate Pass Management System.
      </p>

      ${renderDetailCard('Account Overview', [
        ['Employee Name', targetUser.name || name || 'Employee', true],
        ['Registered Email', to],
        ['Assigned Role', targetUser.roleName || 'Department Staff', true],
        ['Department', targetUser.department || 'Operations'],
        ['Portal Status', 'Active & Ready', true]
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        You can now sign in to your dashboard using your email address and password.
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'ACCOUNT APPROVED',
      badgeType: 'success',
      title: `Welcome to ${companyName}`,
      subtitle: `Your profile has been verified and assigned role: ${targetUser.roleName || 'Department Staff'}.`,
      contentHtml,
      ctaLink: 'https://maruti-denim.pages.dev/login',
      ctaText: 'Log In to Portal'
    });

  } else if (emailType === 'ROLE_CHANGED') {
    mailSubject = mailSubject || `Your role has been updated — ${companyName}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Employee'}, your system access role for <strong>${companyName}</strong> has been updated by an administrator.
      </p>

      ${renderDetailCard('Updated Role Assignment', [
        ['Employee Name', targetUser.name || name || 'Employee', true],
        ['Previous Role', targetUser.previousRole || 'Department Staff'],
        ['New Assigned Role', targetUser.roleName || 'Custom Role', true],
        ['Effective Date', 'Immediate', true]
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        Your updated permissions take effect automatically upon your next portal sign-in.
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'ROLE UPDATED',
      badgeType: 'info',
      title: 'Your Role Has Been Updated',
      subtitle: 'System permissions have been updated for your employee profile.',
      contentHtml,
      ctaLink: 'https://maruti-denim.pages.dev/login',
      ctaText: 'Log In to View Changes'
    });

  } else if (emailType === 'STATUS_CHANGED') {
    const targetUser = user || {};
    const isDeactivated = targetUser.status === 'INACTIVE';
    mailSubject = mailSubject || (isDeactivated ? `Your account access has changed — ${companyName}` : `Your account has been reactivated — ${companyName}`);
    
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Employee'}, your account status on the <strong>${companyName}</strong> portal has been set to <strong>${targetUser.status || 'UPDATED'}</strong> by an administrator.
      </p>

      ${renderDetailCard('Account Status Notice', [
        ['Account Email', to],
        ['Current Status', targetUser.status || 'ACTIVE', true, isDeactivated],
        ['Admin Notes', targetUser.statusReason || 'Administrative status update']
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        ${isDeactivated 
          ? 'If you have questions regarding this access change, please contact system administration.' 
          : 'You may now log in and resume standard portal operations.'}
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: isDeactivated ? 'ACCOUNT SUSPENDED' : 'ACCOUNT ACTIVATED',
      badgeType: isDeactivated ? 'danger' : 'success',
      title: isDeactivated ? 'Your Account Access Has Changed' : 'Your Account Has Been Reactivated',
      subtitle: isDeactivated ? 'Portal access has been suspended by an administrator.' : 'Your access permissions have been fully restored.',
      contentHtml,
      ctaLink: isDeactivated ? null : 'https://maruti-denim.pages.dev/login',
      ctaText: 'Log In'
    });

  } else if (emailType === 'REGISTRATION_REJECTED') {
    mailSubject = mailSubject || `Update on your registration — ${companyName}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Employee'}, your account registration request for the <strong>${companyName}</strong> portal was reviewed and could not be approved at this time.
      </p>

      ${renderDetailCard('Review Decision', [
        ['Decision', 'Registration Declined', true, true],
        ['Reason Provided', targetUser.rejectionReason || 'Registration declined by Administrator']
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        If you have questions regarding this decision, please reach out to your department manager or administrator.
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'REGISTRATION DECLINED',
      badgeType: 'danger',
      title: 'Update on Your Registration',
      subtitle: 'Your registration request was reviewed and could not be approved at this time.',
      contentHtml
    });

  } else if (emailType === 'ACCOUNT_DELETED') {
    mailSubject = mailSubject || `Your account has been removed — ${companyName}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Employee'}, this notification is to inform you that your employee account for <strong>${companyName}</strong> has been removed from the portal by an administrator.
      </p>

      ${renderDetailCard('Account Removal Summary', [
        ['Account Email', to],
        ['Action Taken', 'Account Removed / Deleted', true, true],
        ['Portal Access', 'Revoked', false, true]
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        If you require portal access again or believe this action was taken in error, please contact your administrator or register a new account.
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'ACCOUNT REMOVED',
      badgeType: 'danger',
      title: 'Your Account Has Been Removed',
      subtitle: 'Your employee access profile has been deleted from the portal.',
      contentHtml
    });

  } else if (emailType === 'ADMIN_ROLE_GRANTED') {
    mailSubject = mailSubject || `You've been made a Company Admin for ${companyName}`;
    const targetUser = user || {};
    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || targetUser.name || 'Administrator'}, you have been assigned the <strong>Company Admin</strong> role for <strong>${companyName}</strong>.
      </p>

      ${renderDetailCard('Elevated Privileges Granted', [
        ['Admin Name', targetUser.name || name || 'Administrator', true],
        ['Assigned Role', 'Company Admin', true],
        ['Access Scope', 'Full Company Administration & Approval Controls']
      ])}

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        You now have access to employee approvals, role management, gate pass audits, and company settings.
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: 'ADMIN ACCESS GRANTED',
      badgeType: 'success',
      title: `Company Admin Assigned for ${companyName}`,
      subtitle: 'You have been granted administrative authority over portal settings.',
      contentHtml,
      ctaLink: 'https://maruti-denim.pages.dev/admin',
      ctaText: 'Go to Admin Panel'
    });

  } else {
    // Default: OTP Verification Code (Registration / Forgot Password / Email Change)
    const isForgot = purpose === 'FORGOT_PASSWORD';
    mailSubject = mailSubject || (isForgot ? `Reset your ${companyName} password` : `Your ${companyName} verification code`);
    const otpTitle = isForgot ? 'Reset Your Password' : 'Verify Your Email Address';
    const otpSubtitle = isForgot 
      ? 'Use this single-use code to reset your account password.'
      : 'Use this code to verify your email and continue registration.';

    const contentHtml = `
      <p style="font-size: 14px; color: #374151; line-height: 1.6; margin: 0 0 20px 0;">
        Dear ${name || 'User'}, ${isForgot 
          ? `we received a request to reset your password for your <strong>${companyName}</strong> account.` 
          : `thank you for starting registration with <strong>${companyName}</strong>.`}
        Please enter the verification code below:
      </p>

      <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 24px; text-align: center; margin: 0 0 24px 0;">
        <div style="font-size: 11px; font-weight: 600; color: #64748B; letter-spacing: 1.2px; text-transform: uppercase; margin-bottom: 8px;">Verification Code</div>
        <div style="font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #111827; margin-bottom: 8px;">${rawOtp}</div>
        <div style="font-size: 12px; color: #64748B;">Expires in 10 minutes &bull; Single-Use Only</div>
      </div>

      <p style="font-size: 13px; color: #6B7280; line-height: 1.5; margin: 0;">
        ${isForgot 
          ? 'If you did not request a password reset, no action is needed. However, if you suspect unauthorized access, please contact system administration.' 
          : 'If you did not request this verification code, you can safely ignore this email.'}
      </p>
    `;

    htmlBody = renderMasterEmailTemplate({
      companyName,
      logoUrl,
      badge: isForgot ? 'PASSWORD RESET' : 'VERIFICATION CODE',
      badgeType: isForgot ? 'warning' : 'info',
      title: otpTitle,
      subtitle: otpSubtitle,
      contentHtml
    });
  }

  let lastErrorMsg = null;

  // Strategy 1: Google Webhook / Script Relay (Primary Gateway for Gmail delivery)
  const relayUrl = env?.GMAIL_RELAY_URL || (typeof process !== 'undefined' && process.env?.GMAIL_RELAY_URL) || 'https://script.google.com/macros/s/AKfycbzA9XAYgw3mUlGLa8g6jxCqfbbWdsWbFB5k7hc7NM6t33Ai4zK1EP4OzDTUVtSVjP1ATg/exec';
  if (relayUrl) {
    try {
      const res = await fetch(relayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: to.trim(), subject: mailSubject, html: htmlBody, name }),
        redirect: 'follow'
      });
      if (res.ok) {
        console.log(`[Google Relay] Email successfully delivered to ${to}`);
        return { success: true };
      }
    } catch (e) {
      console.warn('[Google Relay Error]:', e?.message || e);
    }
  }

  // Strategy 2: Resend HTTP Email API
  const resendApiKey = env?.RESEND_API_KEY || (typeof process !== 'undefined' && process.env?.RESEND_API_KEY) || '';
  if (resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: `${companyName} <onboarding@resend.dev>`,
          to: [to.trim()],
          subject: mailSubject,
          html: htmlBody
        })
      });
      if (res.ok) {
        console.log(`[Resend API] Email delivered to ${to}`);
        return { success: true };
      } else {
        const errJson = await res.json().catch(() => ({}));
        console.warn('[Resend API Error Response]:', res.status, errJson);
        if (errJson.message && errJson.message.includes('testing emails to your own email address')) {
          lastErrorMsg = `Resend Testing Domain Restriction: onboarding@resend.dev can only send emails to marutidenim.gatepass@gmail.com. To send emails to ${to}, please verify your custom domain at resend.com/domains or add a Brevo API Key.`;
        } else {
          lastErrorMsg = errJson.message || `Resend API error (${res.status})`;
        }
      }
    } catch (err) {
      console.warn('[Resend API Error]:', err?.message || err);
      lastErrorMsg = err?.message || 'Failed to connect to Resend API';
    }
  }

  // Strategy 3: Brevo / Sendinblue HTTP API
  const brevoApiKey = env?.BREVO_API_KEY || (typeof process !== 'undefined' && process.env?.BREVO_API_KEY);
  if (brevoApiKey) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'api-key': brevoApiKey,
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: companyName, email: 'marutidenim.gatepass@gmail.com' },
          to: [{ email: to.trim(), name: name || 'Employee' }],
          subject: mailSubject,
          htmlContent: htmlBody
        })
      });
      if (res.ok) {
        console.log(`[Brevo API] Email delivered to ${to}`);
        return { success: true };
      }
    } catch (err) {
      console.warn('[Brevo API Error]:', err?.message || err);
    }
  }

  return { success: false, error: lastErrorMsg || 'Email dispatch failed across all available email gateways.' };
}

export async function onRequest(context) {
  const { request } = context;
  _currentEnv = context.env || {};
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-company-code',
    'Content-Type': 'application/json'
  };

  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const getCatalogCompanies = async () => {
      const saCompaniesObj = await getFirebaseData('superadmin_companies') || {};
      const defaults = [
        {
          _id: 'comp_maruti_nandan',
          tenantKey: 'maruti_nandan',
          code: 'MARUTI_NANDAN',
          name: 'MARUTI NANDAN DENIM PVT LTD',
          shortCode: 'MND',
          address: 'Ahmedabad, Gujarat',
          gstNo: '24AAACM1234F1Z1',
          dbName: 'maruti_nandan_rtdb',
          status: 'ACTIVE',
          adminEmail: 'admin@marutidenim.com',
          adminName: 'Maruti Nandan Admin',
          logoUrl: '/Maruti%20denim%20logo.png'
        },
        {
          _id: 'comp_shri_ram',
          tenantKey: 'shri_ram',
          code: 'SHRI_RAM_COT_FAB',
          name: 'SHRI RAM COT FAB',
          shortCode: 'SRCF',
          address: '84, Devraj Industrial Park, Piplaj Pirana Road, Ahmedabad - 382405.',
          gstNo: '24ACTFS8487N1ZV',
          dbName: 'shri_ram_rtdb',
          status: 'ACTIVE',
          adminEmail: 'admin@shriramcotfab.com',
          adminName: 'Shri Ram Admin',
          logoUrl: '/Shri%20Ram%20logo.png'
        },
        {
          _id: 'comp_balaji_polycot',
          tenantKey: 'balaji_polycot',
          code: 'BALAJI_POLYCOT',
          name: 'BALAJI POLYCOT PVT. LTD.',
          shortCode: 'BPPL',
          address: '82, Devraj Industrial Park, Piplaj Pirana Road, Ahmedabad - 382405.',
          gstNo: '24AAECB8723G1ZT',
          dbName: 'balaji_polycot_rtdb',
          status: 'ACTIVE',
          adminEmail: 'admin@balajipolycot.com',
          adminName: 'Balaji Polycot Admin',
          logoUrl: '/balaji%20polycot%20logo.png'
        }
      ];

      const mapByTenant = {};
      defaults.forEach(c => { mapByTenant[c.tenantKey] = c; });
      Object.entries(saCompaniesObj).forEach(([k, c]) => {
        if (c && typeof c === 'object') {
          const tKey = resolveTenantKey(c.tenantKey || c.code || k);
          mapByTenant[tKey] = {
            ...(mapByTenant[tKey] || {}),
            _id: c._id || k,
            tenantKey: tKey,
            ...c
          };
        }
      });
      return Object.values(mapByTenant);
    };

    // 1. GET /api/companies / GET /api/companies/public (Non-SuperAdmin public listing)
    if (pathname.includes('/companies') && !pathname.includes('/superadmin')) {
      const allComps = await getCatalogCompanies();
      const activeComps = allComps.filter(c => (c.status || 'ACTIVE') === 'ACTIVE');
      return new Response(JSON.stringify({ success: true, companies: activeComps, data: activeComps }), { headers: corsHeaders });
    }

    let body = {};
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      try { body = await request.json(); } catch (e) {}
    }

    // Resolve tenant company details accurately for all 3 companies
    const rawCompanyCode = request.headers.get('x-company-code') || body.companyCode || 'maruti_nandan';
    const tenantKey = resolveTenantKey(rawCompanyCode);
    const currentCompany = COMPANIES_CATALOG[tenantKey] || COMPANIES_CATALOG.maruti_nandan;

    // 2. POST /api/auth/admin-login (Company Admin Login)
    if (pathname.includes('/admin-login')) {
      const { email, password } = body;
      if (!email || !password) {
        return new Response(JSON.stringify({ success: false, message: 'Admin email and password are required.' }), { status: 400, headers: corsHeaders });
      }

      const cleanEmail = String(email).toLowerCase().trim();
      const inputPass = String(password || '').trim();

      // Auto-detect company tenant from admin email or catalog
      let adminCompanyKey = tenantKey;
      if (cleanEmail === 'admin@shriramcotfab.com') adminCompanyKey = 'shri_ram';
      else if (cleanEmail === 'admin@balajipolycot.com') adminCompanyKey = 'balaji_polycot';
      else if (cleanEmail === 'admin@marutidenim.com') adminCompanyKey = 'maruti_nandan';
      else {
        const allComps = await getCatalogCompanies();
        const matchedComp = allComps.find(c => String(c.adminEmail || '').toLowerCase().trim() === cleanEmail);
        if (matchedComp) adminCompanyKey = matchedComp.tenantKey || resolveTenantKey(matchedComp.code);
      }

      const targetCompany = COMPANIES_CATALOG[adminCompanyKey] || currentCompany;

      const usersData = await getFirebaseData(`companies/${adminCompanyKey}/users`) || {};
      let foundUser = null;
      for (const [id, userObj] of Object.entries(usersData)) {
        if (userObj && String(userObj.email).toLowerCase().trim() === cleanEmail) {
          foundUser = { _id: id, id, ...userObj };
          break;
        }
      }

      const envAdminPasses = String(_currentEnv?.ADMIN_DEFAULT_PASSWORD || (typeof process !== 'undefined' && process.env?.ADMIN_DEFAULT_PASSWORD) || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const validAdminPasswords = [...envAdminPasses];
      if (foundUser?.password && !String(foundUser.password).startsWith('ENC::') && !String(foundUser.password).startsWith('$2')) {
        validAdminPasswords.push(String(foundUser.password).trim());
      }

      if (validAdminPasswords.length === 0 || !validAdminPasswords.includes(inputPass)) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid admin email address or password.' }), { status: 401, headers: corsHeaders });
      }

      // Check if an employee without admin role is trying to log in as admin
      if (foundUser && foundUser.roleCode && foundUser.roleCode !== 'admin' && foundUser.roleName !== 'Admin' && foundUser.roleName !== 'Company Admin' && cleanEmail !== targetCompany.adminEmail) {
        return new Response(JSON.stringify({ success: false, message: 'Access denied. This portal is restricted to Company Administrators.' }), { status: 403, headers: corsHeaders });
      }

      if (!foundUser) {
        foundUser = {
          _id: 'admin_' + adminCompanyKey,
          id: 'admin_' + adminCompanyKey,
          name: targetCompany.adminName,
          email: cleanEmail,
          roleName: 'Admin',
          roleCode: 'admin',
          status: 'APPROVED',
          companyCode: adminCompanyKey
        };
      }

      const token = await signJwt({
        id: foundUser._id,
        email: cleanEmail,
        companyCode: adminCompanyKey,
        roleName: 'Admin',
        roleCode: 'admin'
      });

      return new Response(JSON.stringify({
        success: true,
        message: 'Admin authenticated successfully',
        token,
        user: {
          _id: foundUser._id,
          name: (foundUser.name && !String(foundUser.name).startsWith('ENC::')) ? foundUser.name : targetCompany.adminName,
          email: cleanEmail,
          roleName: 'Admin',
          roleCode: 'admin',
          role: { _id: 'r_admin', code: 'admin', name: 'Admin', permissions: ['*'] },
          permissions: ['*'],
          status: 'APPROVED',
          companyCode: adminCompanyKey,
          company: targetCompany
        }
      }), { headers: corsHeaders });
    }

    // 3. POST /api/auth/login (Employee Login)
    if (pathname.endsWith('/login') && !pathname.includes('admin') && !pathname.includes('superadmin')) {
      const { email, password } = body;
      if (!email || !password) {
        return new Response(JSON.stringify({ success: false, message: 'Please provide email and password.' }), { status: 400, headers: corsHeaders });
      }

      const cleanEmail = String(email).toLowerCase().trim();
      const inputPass = String(password || '').trim();

      const usersData = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      let foundUser = null;

      for (const [id, userObj] of Object.entries(usersData)) {
        if (userObj && String(userObj.email).toLowerCase().trim() === cleanEmail) {
          foundUser = { _id: id, id, ...userObj };
          break;
        }
      }

      if (!foundUser) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid email address or password.' }), { status: 401, headers: corsHeaders });
      }

      const storedPass = String(foundUser.password || '').trim();
      if (!storedPass || storedPass !== inputPass) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid email address or password.' }), { status: 401, headers: corsHeaders });
      }

      if (foundUser.status === 'PENDING_APPROVAL') {
        return new Response(JSON.stringify({ success: false, message: "Your account is awaiting Admin approval. You'll be notified once it's active." }), { status: 403, headers: corsHeaders });
      }

      if (foundUser.status === 'REJECTED') {
        return new Response(JSON.stringify({ success: false, message: 'Your registration was not approved. Contact your administrator.' }), { status: 403, headers: corsHeaders });
      }

      if (foundUser.status === 'INACTIVE' || foundUser.status === 'DEACTIVATED') {
        return new Response(JSON.stringify({ success: false, message: 'Your account has been deactivated. Contact your administrator.' }), { status: 403, headers: corsHeaders });
      }

      const rolesData = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
      let resolvedRole = null;
      if (foundUser.role && rolesData[foundUser.role]) {
        resolvedRole = rolesData[foundUser.role];
      } else if (foundUser.roleCode) {
        resolvedRole = Object.values(rolesData).find(r => r && r.code === foundUser.roleCode) || DEFAULT_SYSTEM_ROLES.find(r => r.code === foundUser.roleCode);
      } else if (foundUser.roleName) {
        resolvedRole = Object.values(rolesData).find(r => r && r.name === foundUser.roleName) || DEFAULT_SYSTEM_ROLES.find(r => r.name === foundUser.roleName);
      }

      const roleCode = resolvedRole?.code || foundUser.roleCode || foundUser.appliedRole || 'department_staff';
      const roleName = resolvedRole?.name || foundUser.roleName || ROLE_NAMES_MAP[roleCode] || 'Department Staff';

      let permissions = [];
      if (resolvedRole && Array.isArray(resolvedRole.permissions) && resolvedRole.permissions.length > 0) {
        permissions = resolvedRole.permissions;
      } else {
        const sysRole = DEFAULT_SYSTEM_ROLES.find(r => r.code === roleCode || r._id === foundUser.role);
        if (sysRole && sysRole.permissions) {
          permissions = sysRole.permissions;
        } else {
          permissions = ['dashboard:view', 'gatepass:view', 'gatepass:create', 'masterdata:view', 'reports:view', 'notifications:view'];
        }
      }

      const token = await signJwt({ id: foundUser._id, email: cleanEmail, companyCode: tenantKey, roleName, roleCode });

      return new Response(JSON.stringify({
        success: true,
        message: 'Logged in successfully',
        token,
        user: {
          _id: foundUser._id,
          name: foundUser.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          department: foundUser.department || '',
          designation: foundUser.designation || '',
          phone: foundUser.phone || '',
          roleName,
          roleCode,
          role: { _id: foundUser.role || resolvedRole?._id || roleCode, code: roleCode, name: roleName, permissions },
          permissions,
          status: foundUser.status || 'APPROVED',
          companyCode: tenantKey,
          company: currentCompany
        }
      }), { headers: corsHeaders });
    }

    // 4. POST /api/superadmin/login
    if (pathname.includes('/superadmin/login')) {
      const { email, password } = body;
      if (!email || !password) {
        return new Response(JSON.stringify({ success: false, message: 'Super Admin email and password are required.' }), { status: 400, headers: corsHeaders });
      }
      const cleanEmail = String(email).toLowerCase().trim();
      const inputPass = String(password).trim();

      const saUsersObj = await getFirebaseData('superadmin_users') || {};
      let foundSa = Object.entries(saUsersObj).map(([id, u]) => ({ _id: id, ...u }))
        .find(u => u && String(u.email || '').toLowerCase().trim() === cleanEmail);

      const envSaPasses = String(_currentEnv?.SUPERADMIN_DEFAULT_PASSWORD || (typeof process !== 'undefined' && process.env?.SUPERADMIN_DEFAULT_PASSWORD) || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const validSaPasswords = [...envSaPasses];
      if (foundSa?.password && !String(foundSa.password).startsWith('$2') && !String(foundSa.password).startsWith('ENC::')) {
        validSaPasswords.push(String(foundSa.password).trim());
      }

      if ((cleanEmail !== 'superadmin@marutidenim.com' && !foundSa) || validSaPasswords.length === 0 || !validSaPasswords.includes(inputPass)) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid Super Admin credentials.' }), { status: 401, headers: corsHeaders });
      }

      const saId = foundSa?._id || 'superadmin_id';
      const saName = foundSa?.name || 'Platform Super Administrator';
      const saEmail = foundSa?.email || 'superadmin@marutidenim.com';

      const saLogId = 'salog_' + Date.now();
      await setFirebaseData(`superadmin_audit_logs/${saLogId}`, {
        _id: saLogId,
        userId: saId,
        userName: saName,
        userEmail: saEmail,
        action: 'SUPER_ADMIN_LOGIN',
        module: 'PLATFORM',
        createdAt: new Date().toISOString()
      });

      const token = await signJwt({ id: saId, email: saEmail, role: 'SUPER_ADMIN' });
      return new Response(JSON.stringify({
        success: true,
        message: 'Super Admin authenticated successfully',
        token,
        user: {
          _id: saId,
          name: saName,
          email: saEmail,
          role: 'SUPER_ADMIN'
        }
      }), { headers: corsHeaders });
    }

    // 4.5. SUPER ADMIN PLATFORM ENDPOINTS (/api/superadmin/* except notifications)
    if (pathname.includes('/superadmin/') && !pathname.includes('/notifications')) {
      const computePassReturnState = (p, activeInws) => {
        const passNumLower = String(p.gatePassNumber || p.passNumber || p.passNo || p._id || '').trim().toLowerCase();
        const inwsForPass = activeInws.filter(m => {
          const mGp = String(m.gatePassNumber || m.gatePassNo || '').trim().toLowerCase();
          return mGp === passNumLower || m.gatePassId === p._id;
        });
        const isRet = String(p.passType || p.type || 'Returnable').toLowerCase() === 'returnable';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        let totRet = 0;
        let totRec = 0;
        rawItems.forEach(it => {
          const orig = Number(it.originalQuantity ?? it.quantity ?? 0);
          if (it.returnable !== false || isRet) {
            totRet += orig;
            let recThis = 0;
            const itDesc = (it.description || '').trim().toLowerCase();
            const itId = it._id || it.id;
            inwsForPass.forEach(inw => {
              (inw.items || []).forEach(inwIt => {
                const inwDesc = (inwIt.description || '').trim().toLowerCase();
                const inwId = inwIt.originalItemId || inwIt.gatePassItemId || inwIt._id || inwIt.id;
                if ((itId && inwId && String(itId) === String(inwId)) || (itDesc && inwDesc && itDesc === inwDesc)) {
                  recThis += Number(inwIt.receivedQuantity ?? inwIt.receiveQty ?? 0);
                }
              });
            });
            totRec += Math.min(orig, recThis);
          }
        });
        const pend = Math.max(0, totRet - totRec);
        let rStatus = 'PENDING';
        if (String(p.gatePassStatus || '').toUpperCase() === 'CANCELLED' || String(p.status || '').toLowerCase() === 'cancelled') rStatus = 'CANCELLED';
        else if (p.gatePassStatus === 'CLOSED' || p.status === 'closed' || (pend === 0 && totRet > 0)) rStatus = 'FULLY_RETURNED';
        else if (totRec > 0) rStatus = 'PARTIALLY_RETURNED';
        else rStatus = p.returnStatus || 'PENDING';
        const isClosed = rStatus === 'FULLY_RETURNED' || p.gatePassStatus === 'CLOSED' || p.status === 'closed';
        return {
          ...p,
          returnStatus: rStatus,
          gatePassStatus: rStatus === 'CANCELLED' ? 'CANCELLED' : (isClosed ? 'CLOSED' : (p.gatePassStatus || 'OPEN')),
          status: rStatus === 'CANCELLED' ? 'cancelled' : (isClosed ? 'closed' : (p.status || 'active')),
          totalPendingQty: pend,
          totalReturnedQty: totRec,
          totalReturnableQty: totRet
        };
      };

      const maskPhoneStr = (ph) => {
        if (!ph || String(ph).length < 6) return '******';
        const s = String(ph).trim();
        return `${s.slice(0, 2)}****${s.slice(-4)}`;
      };

      // GET /api/superadmin/me
      if (pathname.endsWith('/superadmin/me')) {
        return new Response(JSON.stringify({
          success: true,
          user: { _id: 'superadmin_id', name: 'Platform Super Administrator', email: 'superadmin@marutidenim.com', role: 'SUPER_ADMIN' }
        }), { headers: corsHeaders });
      }

      // POST /api/superadmin/profile/change-password
      if (pathname.includes('/superadmin/profile/change-password') && method === 'POST') {
        const { currentPassword, newPassword } = body;
        if (!currentPassword || !newPassword) {
          return new Response(JSON.stringify({ success: false, message: 'Current and new passwords are required.' }), { status: 400, headers: corsHeaders });
        }
        const saUsersObj = await getFirebaseData('superadmin_users') || {};
        const firstEntry = Object.entries(saUsersObj)[0];
        const saId = firstEntry ? firstEntry[0] : 'superadmin_root';
        const existing = firstEntry ? firstEntry[1] : {
          _id: saId,
          name: 'Platform Super Administrator',
          email: 'superadmin@marutidenim.com',
          role: 'SUPER_ADMIN'
        };
        existing.password = newPassword;
        existing.updatedAt = new Date().toISOString();
        await setFirebaseData(`superadmin_users/${saId}`, existing);
        return new Response(JSON.stringify({ success: true, message: 'Super Admin password updated successfully.' }), { headers: corsHeaders });
      }

      // GET /api/superadmin/sessions
      if (pathname.includes('/superadmin/sessions')) {
        return new Response(JSON.stringify({
          success: true,
          sessions: [{
            id: 'current-edge-session',
            device: request.headers.get('user-agent') || 'Web Browser',
            ipAddress: request.headers.get('cf-connecting-ip') || 'Edge Client',
            lastActive: new Date().toISOString(),
            isCurrent: true
          }]
        }), { headers: corsHeaders });
      }

      const allCatalog = await getCatalogCompanies();

      // GET /api/superadmin/companies/:code/details
      if (pathname.includes('/superadmin/companies/') && pathname.endsWith('/details')) {
        const parts = pathname.split('/');
        const compCode = decodeURIComponent(parts[parts.length - 2]);
        const tKey = resolveTenantKey(compCode);
        const company = allCatalog.find(c => c.tenantKey === tKey || String(c.code).toLowerCase() === compCode.toLowerCase()) || allCatalog[0];

        const [usersObj, gpObj, miObj] = await Promise.all([
          getFirebaseData(`companies/${tKey}/users`),
          getFirebaseData(`companies/${tKey}/gate_passes`),
          getFirebaseData(`companies/${tKey}/material_inward`)
        ]);
        const uList = Object.entries(usersObj || {}).map(([id, u]) => ({ _id: id, ...u }));
        const miList = Object.entries(miObj || {}).map(([id, m]) => ({ _id: id, ...m })).filter(m => String(m.status || '').toUpperCase() !== 'CANCELLED');
        const gpList = Object.entries(gpObj || {}).map(([id, g]) => computePassReturnState({ _id: id, ...g }, miList));

        return new Response(JSON.stringify({
          success: true,
          company,
          telemetry: {
            usersCount: uList.length,
            pendingApprovals: uList.filter(u => u.status === 'PENDING_APPROVAL').length,
            gatePassesCount: gpList.length,
            activeGatePasses: gpList.filter(g => g.gatePassStatus !== 'CLOSED' && g.gatePassStatus !== 'CANCELLED').length,
            pendingReturnable: gpList.filter(g => g.totalPendingQty > 0 && g.gatePassStatus !== 'CANCELLED').length,
            closedGatePasses: gpList.filter(g => g.gatePassStatus === 'CLOSED' || g.returnStatus === 'FULLY_RETURNED').length,
            inwardCount: miList.length,
            recentGatePasses: gpList.slice(-8).reverse()
          }
        }), { headers: corsHeaders });
      }

      // PATCH /api/superadmin/companies/:code/status
      if (pathname.includes('/superadmin/companies/') && pathname.endsWith('/status') && method === 'PATCH') {
        const parts = pathname.split('/');
        const compCode = decodeURIComponent(parts[parts.length - 2]);
        const tKey = resolveTenantKey(compCode);
        const company = allCatalog.find(c => c.tenantKey === tKey || String(c.code).toLowerCase() === compCode.toLowerCase());
        if (!company) {
          return new Response(JSON.stringify({ success: false, message: 'Company not found.' }), { status: 404, headers: corsHeaders });
        }
        const targetStatus = (body.status || 'ACTIVE').toUpperCase();
        const updatedComp = { ...company, status: targetStatus, updatedAt: new Date().toISOString() };
        await setFirebaseData(`superadmin_companies/${tKey}`, updatedComp);
        return new Response(JSON.stringify({ success: true, message: `Company '${company.name}' is now ${targetStatus}.`, company: updatedComp }), { headers: corsHeaders });
      }

      // POST /api/superadmin/companies
      if (pathname.endsWith('/superadmin/companies') && method === 'POST') {
        const { name, code, address = '', gstNo = '', adminName = 'Company Admin', adminEmail, adminPassword = '' } = body;
        if (!name || !code) {
          return new Response(JSON.stringify({ success: false, message: 'Company Name and Code are required.' }), { status: 400, headers: corsHeaders });
        }
        const tKey = String(code).toLowerCase().trim().replace(/\s+/g, '_');
        const newComp = {
          _id: 'comp_' + tKey,
          tenantKey: tKey,
          code: String(code).toUpperCase().trim(),
          name: String(name).trim(),
          address,
          gstNo,
          dbName: `${tKey}_rtdb`,
          status: 'ACTIVE',
          adminName,
          adminEmail: adminEmail || `admin@${tKey}.com`,
          logoUrl: '/Maruti%20denim%20logo.png',
          createdAt: new Date().toISOString()
        };
        await setFirebaseData(`superadmin_companies/${tKey}`, newComp);
        if (adminEmail) {
          await setFirebaseData(`companies/${tKey}/users/admin_${tKey}`, {
            _id: `admin_${tKey}`,
            id: `admin_${tKey}`,
            name: adminName,
            email: String(adminEmail).toLowerCase().trim(),
            password: adminPassword,
            role: 'r_admin',
            roleCode: 'admin',
            roleName: 'Admin',
            department: 'Admin',
            designation: 'Company Administrator',
            status: 'APPROVED',
            companyCode: tKey,
            isEmailVerified: true,
            createdAt: new Date().toISOString()
          });
        }
        return new Response(JSON.stringify({ success: true, message: `Company '${newComp.name}' provisioned successfully.`, company: newComp }), { headers: corsHeaders });
      }

      // GET /api/superadmin/companies
      if (pathname.endsWith('/superadmin/companies')) {
        const searchQ = (url.searchParams.get('search') || '').toLowerCase().trim();
        const statusQ = (url.searchParams.get('status') || 'ALL').toUpperCase();
        let list = allCatalog;
        if (statusQ !== 'ALL') list = list.filter(c => String(c.status || 'ACTIVE').toUpperCase() === statusQ);
        if (searchQ) {
          list = list.filter(c =>
            c.name.toLowerCase().includes(searchQ) ||
            c.code.toLowerCase().includes(searchQ) ||
            (c.adminEmail && c.adminEmail.toLowerCase().includes(searchQ))
          );
        }
        return new Response(JSON.stringify({ success: true, companies: list, total: list.length }), { headers: corsHeaders });
      }

      // GET /api/superadmin/company-admins
      if (pathname.endsWith('/superadmin/company-admins')) {
        const admins = await Promise.all(allCatalog.map(async (c) => {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const uObj = await getFirebaseData(`companies/${tKey}/users`) || {};
          return {
            companyCode: tKey,
            companyName: c.name,
            status: c.status || 'ACTIVE',
            adminName: c.adminName || 'Company Admin',
            adminEmail: c.adminEmail,
            totalUsers: Object.keys(uObj).length
          };
        }));
        return new Response(JSON.stringify({ success: true, admins }), { headers: corsHeaders });
      }

      // POST /api/superadmin/company-admins/reassign
      if (pathname.includes('/superadmin/company-admins/reassign') && method === 'POST') {
        const { companyCode: cCode, adminName, adminEmail, adminPassword = '' } = body;
        if (!cCode || !adminEmail) {
          return new Response(JSON.stringify({ success: false, message: 'Company code and Admin email are required.' }), { status: 400, headers: corsHeaders });
        }
        const tKey = resolveTenantKey(cCode);
        const comp = allCatalog.find(c => c.tenantKey === tKey) || {};
        await setFirebaseData(`superadmin_companies/${tKey}`, { ...comp, tenantKey: tKey, adminName: adminName || comp.adminName, adminEmail: adminEmail.toLowerCase().trim(), updatedAt: new Date().toISOString() });
        await setFirebaseData(`companies/${tKey}/users/admin_${tKey}`, {
          _id: `admin_${tKey}`,
          id: `admin_${tKey}`,
          name: adminName || comp.adminName || 'Company Admin',
          email: adminEmail.toLowerCase().trim(),
          password: adminPassword,
          role: 'r_admin',
          roleCode: 'admin',
          roleName: 'Admin',
          department: 'Admin',
          designation: 'Company Administrator',
          status: 'APPROVED',
          companyCode: tKey,
          isEmailVerified: true,
          updatedAt: new Date().toISOString()
        });
        return new Response(JSON.stringify({ success: true, message: 'Company Administrator reassigned successfully.' }), { headers: corsHeaders });
      }

      // Helper for scoped companies
      const requestedComp = url.searchParams.get('companyCode') || 'ALL';
      const scopedCatalog = requestedComp.toUpperCase() === 'ALL'
        ? allCatalog
        : allCatalog.filter(c => c.tenantKey === resolveTenantKey(requestedComp) || String(c.code).toLowerCase() === requestedComp.toLowerCase());

      // GET /api/superadmin/dashboard-stats
      if (pathname.includes('/superadmin/dashboard-stats')) {
        const timeframe = url.searchParams.get('timeframe') || '30d';
        let totalUsers = 0, totalGatePassesInPeriod = 0, activeGatePasses = 0, partiallyReturned = 0, closedGatePasses = 0, totalInwardEntries = 0, pendingReturnableCount = 0;
        let recentGatePasses = [], recentInwardEntries = [], recentActivities = [], pendingReturnableRecords = [], alerts = [];

        const companyStats = await Promise.all(scopedCatalog.map(async (c) => {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const [uObj, gpObj, miObj, logObj] = await Promise.all([
            getFirebaseData(`companies/${tKey}/users`),
            getFirebaseData(`companies/${tKey}/gate_passes`),
            getFirebaseData(`companies/${tKey}/material_inward`),
            getFirebaseData(`companies/${tKey}/audit_logs`)
          ]);
          const uCount = Object.keys(uObj || {}).length;
          const miList = Object.entries(miObj || {}).map(([id, m]) => ({ _id: id, ...m, tenantCode: tKey, tenantName: c.name }));
          const activeMiList = miList.filter(m => String(m.status || '').toUpperCase() !== 'CANCELLED');
          const gpList = Object.entries(gpObj || {}).map(([id, g]) => ({
            ...computePassReturnState({ _id: id, ...g }, activeMiList),
            tenantCode: tKey,
            tenantName: c.name
          }));
          const logList = Object.entries(logObj || {}).map(([id, l]) => ({ _id: id, ...l, tenantCode: tKey, tenantName: c.name }));

          const gpActive = gpList.filter(g => g.gatePassStatus !== 'CLOSED' && g.gatePassStatus !== 'CANCELLED').length;
          const gpPartial = gpList.filter(g => g.returnStatus === 'PARTIALLY_RETURNED').length;
          const gpClosed = gpList.filter(g => g.gatePassStatus === 'CLOSED' || g.returnStatus === 'FULLY_RETURNED').length;
          const gpPendingRet = gpList.filter(g => g.totalPendingQty > 0 && g.gatePassStatus !== 'CANCELLED').length;

          totalUsers += uCount;
          totalGatePassesInPeriod += gpList.length;
          activeGatePasses += gpActive;
          partiallyReturned += gpPartial;
          closedGatePasses += gpClosed;
          totalInwardEntries += activeMiList.length;
          pendingReturnableCount += gpPendingRet;

          recentGatePasses.push(...gpList);
          recentInwardEntries.push(...activeMiList);
          recentActivities.push(...logList);
          pendingReturnableRecords.push(...gpList.filter(g => g.totalPendingQty > 0 && g.gatePassStatus !== 'CANCELLED'));

          if (c.status === 'INACTIVE') {
            alerts.push({ id: `alert-inact-${tKey}`, type: 'COMPANY_INACTIVE', severity: 'warning', title: `Company Inactive: ${c.name}`, message: `${c.name} is currently suspended.`, companyCode: tKey, timestamp: new Date().toISOString() });
          }

          return {
            _id: c._id,
            name: c.name,
            code: c.tenantKey,
            address: c.address,
            gstNo: c.gstNo,
            status: c.status || 'ACTIVE',
            adminEmail: c.adminEmail,
            usersCount: uCount,
            gatePassesInPeriod: gpList.length,
            activeGatePasses: gpActive,
            partiallyReturned: gpPartial,
            closedGatePasses: gpClosed,
            inwardInPeriod: activeMiList.length,
            pendingReturnable: gpPendingRet,
            overdueReturnables: 0,
            lastActivityAt: gpList[0]?.createdAt || logList[0]?.createdAt || new Date().toISOString(),
            isAvailable: true,
            dbConnected: true
          };
        }));

        recentGatePasses.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        recentInwardEntries.sort((a, b) => new Date(b.createdAt || b.inwardDate || 0) - new Date(a.createdAt || a.inwardDate || 0));
        recentActivities.sort((a, b) => new Date(b.createdAt || b.timestamp || 0) - new Date(a.createdAt || a.timestamp || 0));

        return new Response(JSON.stringify({
          success: true,
          asOf: new Date().toISOString(),
          filters: { companyCode: requestedComp.toUpperCase(), timeframe },
          stats: {
            totalCompanies: allCatalog.length,
            totalUsers,
            totalGatePassesInPeriod,
            activeGatePasses,
            partiallyReturned,
            closedGatePasses,
            totalInwardEntries,
            pendingReturnableCount,
            overdueReturnableCount: 0
          },
          companies: companyStats,
          trends: [],
          statusDistribution: [
            { label: 'Active / Open', count: activeGatePasses, color: '#3B82F6' },
            { label: 'Partially Returned', count: partiallyReturned, color: '#F59E0B' },
            { label: 'Closed / Completed', count: closedGatePasses, color: '#10B981' }
          ],
          inwardOverview: {
            totalInwardEntries,
            pendingReturnableCount,
            overdueReturnableCount: 0,
            pendingRecords: pendingReturnableRecords.slice(0, 10)
          },
          recentGatePasses: recentGatePasses.slice(0, 10),
          recentInwardEntries: recentInwardEntries.slice(0, 10),
          recentActivities: recentActivities.slice(0, 12),
          alerts
        }), { headers: corsHeaders });
      }

      // GET /api/superadmin/gate-passes
      if (pathname.includes('/superadmin/gate-passes')) {
        const statusF = (url.searchParams.get('status') || 'ALL').toUpperCase();
        const typeF = (url.searchParams.get('passType') || 'ALL').toUpperCase();
        const searchQ = (url.searchParams.get('search') || '').toLowerCase().trim();
        const page = parseInt(url.searchParams.get('page') || '1', 10);
        const limit = parseInt(url.searchParams.get('limit') || '15', 10);

        let allGps = [];
        for (const c of scopedCatalog) {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const [gpObj, miObj] = await Promise.all([
            getFirebaseData(`companies/${tKey}/gate_passes`),
            getFirebaseData(`companies/${tKey}/material_inward`)
          ]);
          const miList = Object.entries(miObj || {}).map(([id, m]) => ({ _id: id, ...m })).filter(m => String(m.status || '').toUpperCase() !== 'CANCELLED');
          Object.entries(gpObj || {}).forEach(([id, g]) => {
            const dyn = computePassReturnState({ _id: id, ...g }, miList);
            allGps.push({ ...dyn, companyCode: tKey, companyTitle: c.name });
          });
        }

        if (statusF !== 'ALL') {
          allGps = allGps.filter(g => String(g.status || '').toUpperCase() === statusF || String(g.gatePassStatus || '').toUpperCase() === statusF || String(g.returnStatus || '').toUpperCase() === statusF);
        }
        if (typeF !== 'ALL') {
          allGps = allGps.filter(g => String(g.passType || g.type || '').toUpperCase().replace(/-/g, '_') === typeF);
        }
        if (searchQ) {
          allGps = allGps.filter(g =>
            String(g.gatePassNumber || '').toLowerCase().includes(searchQ) ||
            String(g.companyName || g.partyName || '').toLowerCase().includes(searchQ) ||
            String(g.createdBy || '').toLowerCase().includes(searchQ) ||
            String(g.vehicleNumber || '').toLowerCase().includes(searchQ)
          );
        }

        allGps.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        const total = allGps.length;
        const paginated = allGps.slice((page - 1) * limit, page * limit);
        return new Response(JSON.stringify({ success: true, gatePasses: paginated, total, pages: Math.ceil(total / limit) || 1 }), { headers: corsHeaders });
      }

      // GET /api/superadmin/inward-returnables
      if (pathname.includes('/superadmin/inward-returnables')) {
        const retF = (url.searchParams.get('returnStatus') || 'ALL').toUpperCase();
        const searchQ = (url.searchParams.get('search') || '').toLowerCase().trim();
        const page = parseInt(url.searchParams.get('page') || '1', 10);
        const limit = parseInt(url.searchParams.get('limit') || '15', 10);

        let rows = [];
        for (const c of scopedCatalog) {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const [gpObj, miObj] = await Promise.all([
            getFirebaseData(`companies/${tKey}/gate_passes`),
            getFirebaseData(`companies/${tKey}/material_inward`)
          ]);
          const miList = Object.entries(miObj || {}).map(([id, m]) => ({ _id: id, ...m })).filter(m => String(m.status || '').toUpperCase() !== 'CANCELLED');
          Object.entries(gpObj || {}).forEach(([id, g]) => {
            if (String(g.passType || g.type || 'Returnable').toLowerCase() === 'returnable') {
              const dyn = computePassReturnState({ _id: id, ...g }, miList);
              rows.push({ ...dyn, companyCode: tKey, companyTitle: c.name });
            }
          });
        }
        if (retF !== 'ALL') rows = rows.filter(r => r.returnStatus === retF);
        if (searchQ) {
          rows = rows.filter(r =>
            String(r.gatePassNumber || '').toLowerCase().includes(searchQ) ||
            String(r.companyName || r.partyName || '').toLowerCase().includes(searchQ) ||
            String(r.createdBy || '').toLowerCase().includes(searchQ)
          );
        }
        rows.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        const total = rows.length;
        const paginated = rows.slice((page - 1) * limit, page * limit);
        return new Response(JSON.stringify({ success: true, inwardReturnables: paginated, total, pages: Math.ceil(total / limit) || 1 }), { headers: corsHeaders });
      }

      // GET /api/superadmin/users/:companyCode/:userId (Unmasked User Detail)
      if (pathname.includes('/superadmin/users/') && method === 'GET') {
        const parts = pathname.split('/');
        const userId = decodeURIComponent(parts[parts.length - 1]);
        const cCode = decodeURIComponent(parts[parts.length - 2]);
        const tKey = resolveTenantKey(cCode);
        const u = await getFirebaseData(`companies/${tKey}/users/${userId}`);
        if (!u) return new Response(JSON.stringify({ success: false, message: 'User not found.' }), { status: 404, headers: corsHeaders });
        return new Response(JSON.stringify({ success: true, user: { _id: userId, companyCode: tKey, ...u } }), { headers: corsHeaders });
      }

      // GET /api/superadmin/users
      if (pathname.endsWith('/superadmin/users')) {
        const statusF = (url.searchParams.get('status') || 'ALL').toUpperCase();
        const roleF = (url.searchParams.get('role') || 'ALL').toLowerCase();
        const searchQ = (url.searchParams.get('search') || '').toLowerCase().trim();
        const page = parseInt(url.searchParams.get('page') || '1', 10);
        const limit = parseInt(url.searchParams.get('limit') || '15', 10);

        let allUsers = [];
        for (const c of scopedCatalog) {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const uObj = await getFirebaseData(`companies/${tKey}/users`) || {};
          Object.entries(uObj).forEach(([id, u]) => {
            allUsers.push({
              _id: id,
              id,
              name: u.name || 'Staff Member',
              email: maskEmail(u.email),
              phone: maskPhoneStr(u.phone),
              department: u.department || 'Operations',
              designation: u.designation || 'Staff',
              roleName: u.roleName || 'Department Staff',
              roleCode: u.roleCode || 'department_staff',
              status: u.status || 'APPROVED',
              companyCode: tKey,
              companyTitle: c.name,
              createdAt: u.createdAt
            });
          });
        }
        if (statusF !== 'ALL') {
          allUsers = allUsers.filter(u => statusF === 'ACTIVE' ? (u.status === 'APPROVED' || u.status === 'ACTIVE') : u.status === statusF);
        }
        if (roleF !== 'all') {
          allUsers = allUsers.filter(u => String(u.roleName || '').toLowerCase().includes(roleF) || String(u.roleCode || '').toLowerCase() === roleF);
        }
        if (searchQ) {
          allUsers = allUsers.filter(u =>
            String(u.name || '').toLowerCase().includes(searchQ) ||
            String(u.department || '').toLowerCase().includes(searchQ) ||
            String(u.designation || '').toLowerCase().includes(searchQ)
          );
        }
        const total = allUsers.length;
        const paginated = allUsers.slice((page - 1) * limit, page * limit);
        return new Response(JSON.stringify({ success: true, users: paginated, total, pages: Math.ceil(total / limit) || 1 }), { headers: corsHeaders });
      }

      // GET /api/superadmin/alerts
      if (pathname.endsWith('/superadmin/alerts')) {
        const alerts = [];
        for (const c of allCatalog) {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          if (c.status === 'INACTIVE') {
            alerts.push({ id: `alert-inact-${tKey}`, type: 'COMPANY_INACTIVE', severity: 'warning', title: `Company Inactive: ${c.name}`, message: `${c.name} is currently suspended.`, companyCode: tKey, timestamp: new Date().toISOString() });
          }
          const uObj = await getFirebaseData(`companies/${tKey}/users`) || {};
          const pendUsers = Object.values(uObj).filter(u => u.status === 'PENDING_APPROVAL').length;
          if (pendUsers > 0) {
            alerts.push({ id: `alert-users-${tKey}`, type: 'PENDING_USER_APPROVALS', severity: 'info', title: `Pending Staff Approvals: ${c.name}`, message: `${pendUsers} user registration(s) awaiting Company Admin approval.`, companyCode: tKey, timestamp: new Date().toISOString() });
          }
        }
        return new Response(JSON.stringify({ success: true, alerts }), { headers: corsHeaders });
      }

      // GET /api/superadmin/audit-logs(/export)
      if (pathname.includes('/superadmin/audit-logs')) {
        let allLogs = [];
        for (const c of scopedCatalog) {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const logsObj = await getFirebaseData(`companies/${tKey}/audit_logs`) || {};
          Object.entries(logsObj).forEach(([id, l]) => {
            allLogs.push({ _id: id, ...l, companyCode: tKey, companyTitle: c.name });
          });
        }
        allLogs.sort((a, b) => new Date(b.createdAt || b.timestamp || 0) - new Date(a.createdAt || a.timestamp || 0));

        if (pathname.endsWith('/export')) {
          const csvRows = ['Timestamp,Company,User,Module,Action,Description,Target'];
          allLogs.forEach(l => {
            const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
            csvRows.push([esc(l.createdAt || l.timestamp), esc(l.companyTitle), esc(l.user || l.actor), esc(l.module), esc(l.action), esc(l.description), esc(l.target)].join(','));
          });
          return new Response(csvRows.join('\n'), {
            headers: {
              ...corsHeaders,
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="SuperAdmin_Audit_Logs.csv"'
            }
          });
        }

        const page = parseInt(url.searchParams.get('page') || '1', 10);
        const limit = parseInt(url.searchParams.get('limit') || '15', 10);
        const searchQ = (url.searchParams.get('search') || '').toLowerCase().trim();
        if (searchQ) {
          allLogs = allLogs.filter(l =>
            String(l.description || '').toLowerCase().includes(searchQ) ||
            String(l.user || l.actor || '').toLowerCase().includes(searchQ) ||
            String(l.target || '').toLowerCase().includes(searchQ)
          );
        }
        const total = allLogs.length;
        const paginated = allLogs.slice((page - 1) * limit, page * limit);
        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          logs: paginated,
          pagination: { total, pages: Math.ceil(total / limit) || 1, currentPage: page, limit }
        }), { headers: corsHeaders });
      }

      // GET /api/superadmin/reports/analytics & /export
      if (pathname.includes('/superadmin/reports')) {
        const analytics = await Promise.all(scopedCatalog.map(async (c) => {
          const tKey = c.tenantKey || resolveTenantKey(c.code);
          const [gpObj, uObj] = await Promise.all([
            getFirebaseData(`companies/${tKey}/gate_passes`),
            getFirebaseData(`companies/${tKey}/users`)
          ]);
          const gpList = Object.values(gpObj || {});
          return {
            companyCode: tKey,
            companyName: c.name,
            totalGatePasses: gpList.length,
            activeGatePasses: gpList.filter(g => g.gatePassStatus !== 'CLOSED' && g.gatePassStatus !== 'CANCELLED').length,
            returnableGatePasses: gpList.filter(g => String(g.passType || g.type || 'Returnable').toLowerCase() === 'returnable').length,
            totalUsers: Object.keys(uObj || {}).length
          };
        }));

        if (pathname.endsWith('/export')) {
          const csvRows = ['Company,Code,Total Gate Passes,Active Gate Passes,Returnable Gate Passes,Total Users'];
          analytics.forEach(a => {
            csvRows.push(`"${a.companyName}","${a.companyCode}",${a.totalGatePasses},${a.activeGatePasses},${a.returnableGatePasses},${a.totalUsers}`);
          });
          return new Response(csvRows.join('\n'), {
            headers: {
              ...corsHeaders,
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="SuperAdmin_Analytics.csv"'
            }
          });
        }

        return new Response(JSON.stringify({ success: true, analytics }), { headers: corsHeaders });
      }
    }

    // 5. REGISTRATION STEP 1 INITIATE
    if (pathname.includes('/register/step1-initiate')) {
      const { name, email, phone, department, designation } = body;
      if (!name || !email || !phone || !department || !designation) {
        return new Response(JSON.stringify({ success: false, message: 'All registration details are required.' }), { status: 400, headers: corsHeaders });
      }

      const cleanEmail = String(email).toLowerCase().trim();

      const usersData = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      for (const [id, u] of Object.entries(usersData)) {
        if (u && String(u.email).toLowerCase().trim() === cleanEmail) {
          if (['APPROVED', 'ACTIVE'].includes(u.status)) {
            return new Response(JSON.stringify({ success: false, message: 'An account with this email address already exists. Please sign in.' }), { status: 400, headers: corsHeaders });
          }
          if (u.status === 'PENDING_APPROVAL') {
            return new Response(JSON.stringify({ success: false, message: 'An account with this email is currently pending Admin approval.' }), { status: 400, headers: corsHeaders });
          }
        }
      }

      const rawOtp = String(Math.floor(100000 + Math.random() * 900000));
      const hashedOtp = await hashOtp(rawOtp);
      const keyEmail = cleanEmail.replace(/[^a-zA-Z0-9]/g, '_');

      const selectedRoleCode = body.appliedRole || 'department_staff';
      const selectedRoleName = ROLE_NAMES_MAP[selectedRoleCode] || 'Department Staff';

      await setFirebaseData(`companies/${tenantKey}/otps/${keyEmail}`, {
        email: cleanEmail,
        otp: rawOtp,
        otpHash: hashedOtp,
        name: String(name).trim(),
        phone: String(phone).trim(),
        department: String(department).trim(),
        designation: String(designation).trim(),
        appliedRole: selectedRoleCode,
        roleCode: selectedRoleCode,
        roleName: selectedRoleName,
        verified: false,
        companyCode: tenantKey,
        createdAt: new Date().toISOString()
      });

      // Dispatch live email to Gmail inbox with company context
      const mailRes = await sendLiveEmail({
        to: cleanEmail,
        subject: `${currentCompany.name} - Email Verification Code`,
        name: String(name).trim(),
        rawOtp,
        companyCode: tenantKey
      }, context.env);

      if (!mailRes || !mailRes.success) {
        return new Response(JSON.stringify({
          success: false,
          message: mailRes?.error || 'Failed to send verification email to your Gmail address. Please verify your email address.'
        }), { status: 400, headers: corsHeaders });
      }

      const registrationToken = await signJwt({ email: cleanEmail, companyCode: tenantKey, step: 1, purpose: 'REGISTRATION' }, getJwtSecret(), 900);

      return new Response(JSON.stringify({
        success: true,
        message: `Verification code sent to ${maskEmail(cleanEmail)}. Please check your email inbox (or Spam folder).`,
        registrationToken,
        maskedEmail: maskEmail(cleanEmail),
        expiresInSeconds: 600
      }), { headers: corsHeaders });
    }

    // 5b. REGISTRATION RESEND OTP
    if (pathname.includes('/register/resend-otp')) {
      const { registrationToken } = body;
      if (!registrationToken) {
        return new Response(JSON.stringify({ success: false, message: 'Registration token required.' }), { status: 400, headers: corsHeaders });
      }

      const decoded = await verifyJwt(registrationToken);
      if (!decoded || decoded.purpose !== 'REGISTRATION') {
        return new Response(JSON.stringify({ success: false, message: 'Registration session expired. Please restart registration.' }), { status: 401, headers: corsHeaders });
      }

      const email = decoded.email;
      const targetTenantKey = resolveTenantKey(decoded.companyCode || tenantKey);
      const keyEmail = email.replace(/[^a-zA-Z0-9]/g, '_');
      const otpRecord = await getFirebaseData(`companies/${targetTenantKey}/otps/${keyEmail}`);

      if (!otpRecord) {
        return new Response(JSON.stringify({ success: false, message: 'Registration details not found. Please restart registration.' }), { status: 404, headers: corsHeaders });
      }

      const rawOtp = String(Math.floor(100000 + Math.random() * 900000));
      const hashedOtp = await hashOtp(rawOtp);

      otpRecord.otp = rawOtp;
      otpRecord.otpHash = hashedOtp;
      otpRecord.verified = false;
      otpRecord.updatedAt = new Date().toISOString();

      await setFirebaseData(`companies/${targetTenantKey}/otps/${keyEmail}`, otpRecord);

      const mailRes = await sendLiveEmail({
        to: email,
        subject: `${currentCompany.name} - Email Verification Code (Resent)`,
        name: otpRecord.name || String(email).split('@')[0],
        rawOtp,
        companyCode: targetTenantKey
      }, context.env);

      if (!mailRes || !mailRes.success) {
        return new Response(JSON.stringify({
          success: false,
          message: mailRes?.error || 'Failed to resend verification email. Please try again.'
        }), { status: 400, headers: corsHeaders });
      }

      return new Response(JSON.stringify({
        success: true,
        message: `A fresh verification code has been sent to ${maskEmail(email)}.`,
        maskedEmail: maskEmail(email),
        expiresInSeconds: 600
      }), { headers: corsHeaders });
    }

    // 5c. FORGOT PASSWORD STEP 1 REQUEST
    if (pathname.includes('/forgot-password/step1-request')) {
      const { email } = body;
      if (!email) {
        return new Response(JSON.stringify({ success: false, message: 'Email address is required.' }), { status: 400, headers: corsHeaders });
      }

      const cleanEmail = String(email).toLowerCase().trim();
      const usersData = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      let foundUser = null;

      for (const [id, u] of Object.entries(usersData)) {
        if (u && String(u.email).toLowerCase().trim() === cleanEmail) {
          foundUser = u;
          break;
        }
      }

      const rawOtp = String(Math.floor(100000 + Math.random() * 900000));
      const hashedOtp = await hashOtp(rawOtp);
      const keyEmail = cleanEmail.replace(/[^a-zA-Z0-9]/g, '_');

      await setFirebaseData(`companies/${tenantKey}/otps/fp_${keyEmail}`, {
        email: cleanEmail,
        otp: rawOtp,
        otpHash: hashedOtp,
        name: foundUser?.name || cleanEmail.split('@')[0],
        purpose: 'FORGOT_PASSWORD',
        verified: false,
        createdAt: new Date().toISOString()
      });

      if (foundUser) {
        await sendLiveEmail({
          to: cleanEmail,
          subject: `${currentCompany.name} - Password Reset OTP Code`,
          name: foundUser.name || cleanEmail.split('@')[0],
          rawOtp,
          companyCode: tenantKey
        }, context.env);
      }

      const resetRequestToken = await signJwt({ email: cleanEmail, companyCode: tenantKey, step: 1, purpose: 'FORGOT_PASSWORD' }, getJwtSecret(), 900);

      return new Response(JSON.stringify({
        success: true,
        message: `If ${maskEmail(cleanEmail)} is registered, a single-use OTP was sent to your email.`,
        resetRequestToken,
        maskedEmail: maskEmail(cleanEmail),
        expiresInSeconds: 600
      }), { headers: corsHeaders });
    }

    // 5d. FORGOT PASSWORD STEP 2 VERIFY OTP
    if (pathname.includes('/forgot-password/step2-verify-otp')) {
      const { resetRequestToken, otp } = body;
      if (!resetRequestToken || !otp) {
        return new Response(JSON.stringify({ success: false, message: 'Reset token and OTP are required.' }), { status: 400, headers: corsHeaders });
      }

      const decoded = await verifyJwt(resetRequestToken);
      if (!decoded || decoded.purpose !== 'FORGOT_PASSWORD') {
        return new Response(JSON.stringify({ success: false, message: 'Invalid or expired reset session. Please restart.' }), { status: 401, headers: corsHeaders });
      }

      const email = decoded.email;
      const keyEmail = email.replace(/[^a-zA-Z0-9]/g, '_');
      const otpRecord = await getFirebaseData(`companies/${tenantKey}/otps/fp_${keyEmail}`);

      if (!otpRecord) {
        return new Response(JSON.stringify({ success: false, message: 'No active OTP verification session found.' }), { status: 404, headers: corsHeaders });
      }

      const inputOtp = String(otp).trim();
      const computedHash = await hashOtp(inputOtp);
      const isMatch = (otpRecord.otp && inputOtp === String(otpRecord.otp).trim()) || (otpRecord.otpHash && computedHash === otpRecord.otpHash);

      if (!isMatch) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid verification code.' }), { status: 400, headers: corsHeaders });
      }

      otpRecord.verified = true;
      await setFirebaseData(`companies/${tenantKey}/otps/fp_${keyEmail}`, otpRecord);

      const verifiedResetToken = await signJwt({ email, companyCode: tenantKey, step: 2, purpose: 'FORGOT_PASSWORD_VERIFIED' }, getJwtSecret(), 900);

      return new Response(JSON.stringify({
        success: true,
        message: 'OTP code verified successfully!',
        verifiedResetToken
      }), { headers: corsHeaders });
    }

    // 5e. FORGOT PASSWORD RESEND OTP
    if (pathname.includes('/forgot-password/resend-otp')) {
      const { resetRequestToken } = body;
      if (!resetRequestToken) {
        return new Response(JSON.stringify({ success: false, message: 'Reset token required.' }), { status: 400, headers: corsHeaders });
      }

      const decoded = await verifyJwt(resetRequestToken);
      if (!decoded || decoded.purpose !== 'FORGOT_PASSWORD') {
        return new Response(JSON.stringify({ success: false, message: 'Reset session expired.' }), { status: 401, headers: corsHeaders });
      }

      const email = decoded.email;
      const keyEmail = email.replace(/[^a-zA-Z0-9]/g, '_');
      const rawOtp = String(Math.floor(100000 + Math.random() * 900000));
      const hashedOtp = await hashOtp(rawOtp);

      await setFirebaseData(`companies/${tenantKey}/otps/fp_${keyEmail}`, {
        email,
        otp: rawOtp,
        otpHash: hashedOtp,
        purpose: 'FORGOT_PASSWORD',
        verified: false,
        updatedAt: new Date().toISOString()
      });

      await sendLiveEmail({
        to: email,
        subject: `${currentCompany.name} - Password Reset OTP Code (Resent)`,
        name: email.split('@')[0],
        rawOtp,
        companyCode: tenantKey
      }, context.env);

      return new Response(JSON.stringify({
        success: true,
        message: `Fresh OTP code sent to ${maskEmail(email)}.`,
        maskedEmail: maskEmail(email),
        expiresInSeconds: 600
      }), { headers: corsHeaders });
    }

    // 5f. FORGOT PASSWORD STEP 3 RESET PASSWORD
    if (pathname.includes('/forgot-password/step3-reset-password')) {
      const { verifiedResetToken, newPassword, confirmPassword } = body;
      if (!verifiedResetToken || !newPassword || !confirmPassword) {
        return new Response(JSON.stringify({ success: false, message: 'Verified token and passwords required.' }), { status: 400, headers: corsHeaders });
      }

      if (newPassword !== confirmPassword) {
        return new Response(JSON.stringify({ success: false, message: 'Passwords do not match.' }), { status: 400, headers: corsHeaders });
      }

      const decoded = await verifyJwt(verifiedResetToken);
      if (!decoded || decoded.purpose !== 'FORGOT_PASSWORD_VERIFIED') {
        return new Response(JSON.stringify({ success: false, message: 'Session expired. Please restart password reset.' }), { status: 401, headers: corsHeaders });
      }

      const email = decoded.email;
      const usersData = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      let userId = null;
      let userObj = null;

      for (const [id, u] of Object.entries(usersData)) {
        if (u && String(u.email).toLowerCase().trim() === email) {
          userId = id;
          userObj = u;
          break;
        }
      }

      if (!userId || !userObj) {
        return new Response(JSON.stringify({ success: false, message: 'User account not found.' }), { status: 404, headers: corsHeaders });
      }

      userObj.password = newPassword;
      userObj.updatedAt = new Date().toISOString();
      await setFirebaseData(`companies/${tenantKey}/users/${userId}`, userObj);

      return new Response(JSON.stringify({
        success: true,
        message: 'Password reset successfully! You can now log in with your new password.'
      }), { headers: corsHeaders });
    }

    // 6. REGISTRATION STEP 2 VERIFY OTP
    if (pathname.includes('/register/step2-verify-otp')) {
      const { registrationToken, otp } = body;
      if (!registrationToken || !otp) {
        return new Response(JSON.stringify({ success: false, message: 'Registration token and 6-digit OTP code are required.' }), { status: 400, headers: corsHeaders });
      }

      const decoded = await verifyJwt(registrationToken);
      if (!decoded || decoded.purpose !== 'REGISTRATION') {
        return new Response(JSON.stringify({ success: false, message: 'Invalid or expired registration session. Please restart registration.' }), { status: 401, headers: corsHeaders });
      }

      const email = decoded.email;
      const targetTenantKey = resolveTenantKey(decoded.companyCode || tenantKey);
      const keyEmail = email.replace(/[^a-zA-Z0-9]/g, '_');
      const otpRecord = await getFirebaseData(`companies/${targetTenantKey}/otps/${keyEmail}`);

      if (!otpRecord) {
        return new Response(JSON.stringify({ success: false, message: 'No active OTP verification session found. Please restart registration.' }), { status: 404, headers: corsHeaders });
      }

      const inputOtp = String(otp).trim();
      const computedHash = await hashOtp(inputOtp);

      const isMatch = (otpRecord.otp && inputOtp === String(otpRecord.otp).trim()) ||
                      (otpRecord.otpHash && computedHash && computedHash === otpRecord.otpHash);

      if (!isMatch) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid verification code. Please check your OTP code.' }), { status: 400, headers: corsHeaders });
      }

      otpRecord.verified = true;
      await setFirebaseData(`companies/${targetTenantKey}/otps/${keyEmail}`, otpRecord);

      const verifiedRegistrationToken = await signJwt({ email, companyCode: targetTenantKey, step: 2, purpose: 'REGISTRATION_VERIFIED' }, getJwtSecret(), 900);

      return new Response(JSON.stringify({
        success: true,
        message: 'Email address verified successfully!',
        verifiedRegistrationToken
      }), { headers: corsHeaders });
    }

    // 7. REGISTRATION STEP 3 CREATE PASSWORD
    if (pathname.includes('/register/step3-create-password')) {
      const { verifiedRegistrationToken, password, confirmPassword } = body;
      if (!verifiedRegistrationToken || !password || !confirmPassword) {
        return new Response(JSON.stringify({ success: false, message: 'Verified token, password, and confirm password are required.' }), { status: 400, headers: corsHeaders });
      }

      if (password !== confirmPassword) {
        return new Response(JSON.stringify({ success: false, message: 'Passwords do not match.' }), { status: 400, headers: corsHeaders });
      }

      const decoded = await verifyJwt(verifiedRegistrationToken);
      if (!decoded || decoded.purpose !== 'REGISTRATION_VERIFIED') {
        return new Response(JSON.stringify({ success: false, message: 'Session expired or invalid. Please verify email again.' }), { status: 401, headers: corsHeaders });
      }

      const email = decoded.email;
      const targetTenantKey = resolveTenantKey(decoded.companyCode || tenantKey);
      const keyEmail = email.replace(/[^a-zA-Z0-9]/g, '_');
      const otpRecord = await getFirebaseData(`companies/${targetTenantKey}/otps/${keyEmail}`);
      const userId = 'usr_' + Date.now();

      const roleCode = otpRecord?.roleCode || otpRecord?.appliedRole || 'department_staff';
      const roleName = otpRecord?.roleName || ROLE_NAMES_MAP[roleCode] || 'Department Staff';

      const newUser = {
        _id: userId,
        id: userId,
        name: otpRecord?.name || email.split('@')[0],
        email,
        phone: otpRecord?.phone || '',
        department: otpRecord?.department || '',
        designation: otpRecord?.designation || '',
        password,
        roleName: roleName,
        roleCode: roleCode,
        appliedRole: roleCode,
        status: 'PENDING_APPROVAL',
        companyCode: targetTenantKey,
        isEmailVerified: true,
        createdAt: new Date().toISOString()
      };

      await setFirebaseData(`companies/${targetTenantKey}/users/${userId}`, newUser);

      // Dispatch Pending Admin Approval email to user
      await sendLiveEmail({
        to: email,
        subject: `Registration Submitted - Pending Admin Approval | ${currentCompany.name}`,
        name: newUser.name,
        emailType: 'PENDING_APPROVAL',
        user: newUser,
        companyCode: targetTenantKey
      }, context.env).catch(err => console.warn('Pending approval email send warning:', err));

      return new Response(JSON.stringify({
        success: true,
        message: 'Registration completed successfully! Your account is now pending Admin approval. A confirmation email has been sent to your inbox.',
        userStatus: 'PENDING_APPROVAL'
      }), { headers: corsHeaders });
    }

    // 8. ADMIN PANEL & USER MANAGEMENT ENDPOINTS

    // GET /api/admin/dashboard-stats
    if (pathname.includes('/admin/dashboard-stats')) {
      const [usersObj, passesObj, inwardsObj, logsObj] = await Promise.all([
        getFirebaseData(`companies/${tenantKey}/users`),
        getFirebaseData(`companies/${tenantKey}/gate_passes`),
        getFirebaseData(`companies/${tenantKey}/material_inward`),
        getFirebaseData(`companies/${tenantKey}/audit_logs`)
      ]);

      const usersList = Object.entries(usersObj || {}).map(([id, u]) => ({ _id: id, id, ...u }));
      const activeInwardsList = Object.entries(inwardsObj || {})
        .map(([id, m]) => ({ _id: id, id, ...m }))
        .filter(m => String(m.status || '').toUpperCase() !== 'CANCELLED');

      const passesList = Object.entries(passesObj || {}).map(([id, p]) => {
        const passNumLower = String(p.gatePassNumber || p.passNumber || p.passNo || id).trim().toLowerCase();
        const inwsForPass = activeInwardsList.filter(m => {
          const mGp = String(m.gatePassNumber || m.gatePassNo || '').trim().toLowerCase();
          return mGp === passNumLower || mGp === id.toLowerCase() || m.gatePassId === id;
        });
        const isRet = String(p.passType || p.type || 'Returnable').toLowerCase() === 'returnable';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        let totRet = 0;
        let totRec = 0;
        rawItems.forEach(it => {
          const orig = Number(it.originalQuantity ?? it.quantity ?? 0);
          if (it.returnable !== false || isRet) {
            totRet += orig;
            let recThis = 0;
            const itDesc = (it.description || '').trim().toLowerCase();
            const itId = it._id || it.id;
            inwsForPass.forEach(inw => {
              (inw.items || []).forEach(inwIt => {
                const inwDesc = (inwIt.description || '').trim().toLowerCase();
                const inwId = inwIt.originalItemId || inwIt.gatePassItemId || inwIt._id || inwIt.id;
                if ((itId && inwId && String(itId) === String(inwId)) || (itDesc && inwDesc && itDesc === inwDesc)) {
                  recThis += Number(inwIt.receivedQuantity ?? inwIt.receiveQty ?? 0);
                }
              });
            });
            totRec += Math.min(orig, recThis);
          }
        });
        const totalPendingQty = Math.max(0, totRet - totRec);
        let returnStatus = 'PENDING';
        if (String(p.gatePassStatus || '').toUpperCase() === 'CANCELLED' || String(p.status || '').toLowerCase() === 'cancelled') {
          returnStatus = 'CANCELLED';
        } else if (p.gatePassStatus === 'CLOSED' || p.status === 'closed' || (totalPendingQty === 0 && totRet > 0)) {
          returnStatus = 'FULLY_RETURNED';
        } else if (totRec > 0) {
          returnStatus = 'PARTIALLY_RETURNED';
        }
        const isClosed = returnStatus === 'FULLY_RETURNED' || p.gatePassStatus === 'CLOSED' || p.status === 'closed';
        const gatePassStatus = returnStatus === 'CANCELLED' ? 'CANCELLED' : (isClosed ? 'CLOSED' : (p.gatePassStatus || 'OPEN'));

        return {
          _id: id,
          id,
          ...p,
          gatePassNumber: p.gatePassNumber || p.passNumber || p.passNo || id,
          returnStatus,
          gatePassStatus,
          isClosed,
          totalPendingQty
        };
      });

      const totalGatePasses = passesList.length;
      const pendingApprovalCount = passesList.filter(p => p.approvalStatus === 'Pending' || String(p.status || '').toUpperCase() === 'PENDING').length;
      const approvedGatePasses = passesList.filter(p => p.approvalStatus === 'Approved' || String(p.status || '').toUpperCase() === 'APPROVED').length;
      const closedGatePasses = passesList.filter(p => p.isClosed).length;
      const activeGatePasses = passesList.filter(p => !p.isClosed && p.gatePassStatus !== 'CANCELLED').length;
      const activeReturnables = passesList.filter(p => p.totalPendingQty > 0 && p.gatePassStatus !== 'CANCELLED').length;
      const pendingGatePasses = passesList.filter(p => p.returnStatus === 'PENDING' && p.gatePassStatus !== 'CANCELLED').length;

      const pendingUsersList = usersList
        .filter(u => u.status === 'PENDING_APPROVAL')
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      const recentActivities = Object.entries(logsObj || {})
        .map(([id, l]) => ({
          _id: id,
          id,
          ...l,
          userName: l.userName || l.user || l.actor || 'Staff',
          userEmail: l.userEmail || '',
          details: l.details && Object.keys(l.details).length > 0 ? l.details : { description: l.description, target: l.target },
          createdAt: l.createdAt || l.timestamp || new Date().toISOString()
        }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10);

      const recentGatePasses = [...passesList]
        .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0))
        .slice(0, 6);

      return new Response(JSON.stringify({
        success: true,
        stats: {
          totalGatePasses,
          activeGatePasses,
          pendingGatePasses,
          approvedGatePasses,
          activeReturnables,
          closedGatePasses,
          totalUsers: usersList.length,
          pendingUserApprovals: pendingUsersList.length
        },
        pendingUsersList,
        recentGatePasses,
        recentActivities,
        returnableBreakdown: [
          { name: 'Pending Approval', value: pendingApprovalCount, color: '#7C3AED' },
          { name: 'Approved & Active', value: activeGatePasses, color: '#0EA5E9' },
          { name: 'Returnable Out', value: activeReturnables, color: '#F59E0B' },
          { name: 'Fully Closed', value: closedGatePasses, color: '#10B981' }
        ]
      }), { headers: corsHeaders });
    }

    // POST /api/admin/gate-passes/:id/force-close
    if (pathname.includes('/admin/gate-passes/') && pathname.endsWith('/force-close') && method === 'POST') {
      const parts = pathname.split('/');
      const passId = parts[parts.length - 2];
      const pass = await getFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`);
      if (!pass) {
        return new Response(JSON.stringify({ success: false, message: 'Gate pass not found.' }), { status: 404, headers: corsHeaders });
      }

      const reason = (body.reason || 'Force closed by Company Administrator').trim();
      const updatedPass = {
        ...pass,
        status: 'closed',
        gatePassStatus: 'CLOSED',
        returnStatus: 'FULLY_RETURNED',
        isClosed: true,
        forceClosed: true,
        forceCloseReason: reason,
        closedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await setFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`, updatedPass);

      const gpNum = updatedPass.gatePassNumber || updatedPass.passNumber || passId;
      await recordAuditLog(tenantKey, {
        action: 'FORCE_CLOSE',
        module: 'GATE_PASS',
        description: `Gate Pass ${gpNum} force closed by Company Admin. Reason: ${reason}`,
        target: gpNum,
        user: 'Company Admin',
        details: { reason }
      });

      await recordNotification(tenantKey, {
        title: 'Gate Pass Force Closed',
        message: `Gate Pass ${gpNum} was force closed by Company Admin (${reason}).`,
        type: 'GATE_PASS_CLOSED',
        category: 'GATE_PASS',
        priority: 'HIGH',
        actionUrl: '/gate-pass/manage'
      });

      return new Response(JSON.stringify({ success: true, message: `Gate Pass ${gpNum} has been force closed.`, data: updatedPass }), { headers: corsHeaders });
    }

    // DELETE /api/admin/users/:id (Delete User)
    if (pathname.includes('/admin/users/') && method === 'DELETE') {
      const userId = pathname.split('/').pop();
      const existing = await getFirebaseData(`companies/${tenantKey}/users/${userId}`) || {};
      await deleteFirebaseData(`companies/${tenantKey}/users/${userId}`);

      await recordAuditLog(tenantKey, {
        action: 'USER_DELETED',
        module: 'USER',
        description: `User account ${existing.email || userId} deleted by Company Admin`,
        target: existing.email || userId,
        user: 'Company Admin'
      });

      if (existing && existing.email) {
        await sendLiveEmail({
          to: existing.email,
          subject: `Account Removal Notice - ${currentCompany.name}`,
          name: existing.name || existing.email.split('@')[0],
          emailType: 'ACCOUNT_DELETED',
          user: existing,
          companyCode: tenantKey
        }, context.env).catch(err => console.warn('Account deleted email error:', err));
      }

      return new Response(JSON.stringify({ success: true, message: `User account '${existing.name || existing.email || userId}' deleted successfully. Notification email sent.` }), { headers: corsHeaders });
    }

    // POST /api/admin/users/:id/approve (Approve User)
    if (pathname.includes('/admin/users/') && pathname.endsWith('/approve')) {
      const parts = pathname.split('/');
      const userId = parts[parts.length - 2];
      const existing = await getFirebaseData(`companies/${tenantKey}/users/${userId}`);
      if (!existing) {
        return new Response(JSON.stringify({ success: false, message: 'User account not found.' }), { status: 404, headers: corsHeaders });
      }

      const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
      const resolvedRole = body.roleId
        ? (rolesObj[body.roleId] || DEFAULT_SYSTEM_ROLES.find(r => r._id === body.roleId || r.code === body.roleId))
        : (rolesObj[existing.role] || DEFAULT_SYSTEM_ROLES.find(r => r._id === existing.role || r.code === existing.roleCode || r.code === existing.appliedRole));

      existing.status = 'APPROVED';
      existing.approvedAt = new Date().toISOString();
      existing.rejectionReason = '';
      if (resolvedRole) {
        existing.role = resolvedRole._id || body.roleId || existing.role;
        existing.roleCode = resolvedRole.code || existing.roleCode || 'department_staff';
        existing.roleName = resolvedRole.name || existing.roleName || 'Department Staff';
      } else {
        if (body.roleName) existing.roleName = body.roleName;
        if (body.roleCode) existing.roleCode = body.roleCode;
      }
      await setFirebaseData(`companies/${tenantKey}/users/${userId}`, existing);

      await recordAuditLog(tenantKey, {
        action: 'USER_APPROVED',
        module: 'USER',
        description: `Approved employee ${existing.name || existing.email} as ${existing.roleName || 'Staff'}`,
        target: existing.email,
        user: 'Company Admin',
        details: { targetName: existing.name, targetEmail: existing.email, assignedRole: existing.roleName }
      });

      // Send Account Approved & Activated Email to User
      if (existing.email) {
        await sendLiveEmail({
          to: existing.email,
          subject: `Account Approved & Activated! | ${currentCompany.name}`,
          name: existing.name || existing.email.split('@')[0],
          emailType: 'ACCOUNT_APPROVED',
          user: existing,
          companyCode: tenantKey
        }, context.env).catch(err => console.warn('Account approved email error:', err));
      }

      return new Response(JSON.stringify({ success: true, message: 'User account approved successfully. Notification email sent to employee.', user: existing }), { headers: corsHeaders });
    }

    // POST /api/admin/users/:id/reject (Reject User)
    if (pathname.includes('/admin/users/') && pathname.endsWith('/reject')) {
      const parts = pathname.split('/');
      const userId = parts[parts.length - 2];
      const existing = await getFirebaseData(`companies/${tenantKey}/users/${userId}`) || {};
      existing.status = 'REJECTED';
      existing.rejectionReason = body.rejectionReason || 'Registration rejected by Administrator';
      await setFirebaseData(`companies/${tenantKey}/users/${userId}`, existing);

      await recordAuditLog(tenantKey, {
        action: 'USER_REJECTED',
        module: 'USER',
        description: `Rejected registration for ${existing.email || userId}`,
        target: existing.email || userId,
        user: 'Company Admin'
      });

      return new Response(JSON.stringify({ success: true, message: 'User registration rejected.' }), { headers: corsHeaders });
    }

    // PATCH /api/admin/users/:id/status (Toggle User Status: Activate / Deactivate)
    if (pathname.includes('/admin/users/') && pathname.endsWith('/status') && method === 'PATCH') {
      const parts = pathname.split('/');
      const userId = parts[parts.length - 2];
      const existing = await getFirebaseData(`companies/${tenantKey}/users/${userId}`) || {};
      const rawSt = (body.status || 'APPROVED').toUpperCase();
      const newStatus = rawSt === 'ACTIVE' ? 'APPROVED' : rawSt;
      existing.status = newStatus;
      existing.statusReason = body.statusReason || (newStatus === 'INACTIVE' ? 'Deactivated by Company Admin' : 'Reactivated by Company Admin');
      existing.updatedAt = new Date().toISOString();

      await setFirebaseData(`companies/${tenantKey}/users/${userId}`, existing);

      await recordAuditLog(tenantKey, {
        action: newStatus === 'INACTIVE' ? 'USER_DEACTIVATED' : 'USER_ACTIVATED',
        module: 'USER',
        description: `${newStatus === 'INACTIVE' ? 'Deactivated' : 'Activated'} user ${existing.email || userId}`,
        target: existing.email || userId,
        user: 'Company Admin'
      });

      // Send live status change email notification to employee
      if (existing.email) {
        await sendLiveEmail({
          to: existing.email,
          subject: newStatus === 'INACTIVE' ? `Account Access Suspended — ${currentCompany.name}` : `Your account has been reactivated — ${currentCompany.name}`,
          name: existing.name || existing.email.split('@')[0],
          emailType: 'STATUS_CHANGED',
          user: existing,
          companyCode: tenantKey
        }, context.env).catch(err => console.warn('Status toggle email error:', err));
      }

      return new Response(JSON.stringify({
        success: true,
        message: `User account ${newStatus === 'INACTIVE' ? 'deactivated' : 'reactivated'} successfully. Notification email sent to employee.`,
        data: existing
      }), { headers: corsHeaders });
    }

    // PATCH/PUT /api/admin/users/:id (Edit User / Update Status)
    if (pathname.includes('/admin/users/') && !pathname.endsWith('/status') && !pathname.endsWith('/approve') && !pathname.endsWith('/reject') && ['PUT', 'PATCH'].includes(method)) {
      const userId = pathname.split('/').pop();
      const existing = await getFirebaseData(`companies/${tenantKey}/users/${userId}`) || {};
      const prevStatus = existing.status;

      const updated = {
        ...existing,
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.email !== undefined ? { email: String(body.email).toLowerCase().trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.department !== undefined ? { department: body.department } : {}),
        ...(body.designation !== undefined ? { designation: body.designation } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        updatedAt: new Date().toISOString()
      };

      if (body.roleId) {
        const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
        const resolvedRole = rolesObj[body.roleId] || DEFAULT_SYSTEM_ROLES.find(r => r._id === body.roleId || r.code === body.roleId);
        if (resolvedRole) {
          updated.role = resolvedRole._id || body.roleId;
          updated.roleCode = resolvedRole.code;
          updated.roleName = resolvedRole.name;
        }
      }

      await setFirebaseData(`companies/${tenantKey}/users/${userId}`, updated);

      await recordAuditLog(tenantKey, {
        action: 'USER_UPDATED',
        module: 'USER',
        description: `Updated user profile for ${updated.email || userId}`,
        target: updated.email || userId,
        user: 'Company Admin'
      });

      if (prevStatus !== updated.status && updated.email) {
        await sendLiveEmail({
          to: updated.email,
          subject: updated.status === 'INACTIVE' ? `Account Access Suspended — ${currentCompany.name}` : `Account Status Update — ${currentCompany.name}`,
          name: updated.name || updated.email.split('@')[0],
          emailType: 'STATUS_CHANGED',
          user: updated,
          companyCode: tenantKey
        }, context.env).catch(err => console.warn('Status change email error:', err));
      }

      return new Response(JSON.stringify({ success: true, message: 'User account updated successfully.', user: updated }), { headers: corsHeaders });
    }

    // GET /api/admin/users
    if (pathname.includes('/admin/users')) {
      const usersObj = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};

      let usersList = Object.entries(usersObj).map(([id, u]) => {
        const cleanName = u.name && !String(u.name).startsWith('ENC::') ? u.name : (u.fullName && !String(u.fullName).startsWith('ENC::') ? u.fullName : (u.email ? u.email.split('@')[0] : 'Staff Member'));
        const cleanEmail = u.email && !String(u.email).startsWith('ENC::') ? u.email : 'user@marutidenim.com';
        const cleanDept = u.department && !String(u.department).startsWith('ENC::') ? u.department : 'Operations';
        const cleanDesig = u.designation && !String(u.designation).startsWith('ENC::') ? u.designation : 'Staff';

        const rCode = u.roleCode || u.appliedRole || (u.roleName === 'Admin' ? 'admin' : 'department_staff');
        const matchedRole = (u.role && rolesObj[u.role]) || DEFAULT_SYSTEM_ROLES.find(r => r._id === u.role || r.code === rCode || r.name === u.roleName);
        const rName = u.roleName || matchedRole?.name || ROLE_NAMES_MAP[rCode] || 'Department Staff';
        const rId = (typeof u.role === 'string' ? u.role : u.role?._id) || matchedRole?._id || rCode;

        return {
          _id: id,
          id,
          ...u,
          name: cleanName,
          email: cleanEmail,
          department: cleanDept,
          designation: cleanDesig,
          role: { _id: rId, id: rId, code: rCode, name: rName },
          roleCode: rCode,
          roleName: rName,
          status: u.status || 'APPROVED'
        };
      });

      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const statusF = (url.searchParams.get('status') || 'ALL').toUpperCase();
      const deptF = url.searchParams.get('department') || 'ALL';
      const roleF = url.searchParams.get('role') || 'ALL';

      if (statusF !== 'ALL') {
        usersList = usersList.filter(u => statusF === 'ACTIVE' ? (u.status === 'APPROVED' || u.status === 'ACTIVE') : u.status === statusF);
      }
      if (deptF !== 'ALL') {
        usersList = usersList.filter(u => String(u.department || '').toLowerCase() === deptF.toLowerCase());
      }
      if (roleF !== 'ALL') {
        usersList = usersList.filter(u => String(u.roleName || '').toLowerCase() === roleF.toLowerCase() || String(u.roleCode || '').toLowerCase() === roleF.toLowerCase());
      }
      if (search) {
        usersList = usersList.filter(u =>
          String(u.name || '').toLowerCase().includes(search) ||
          String(u.email || '').toLowerCase().includes(search) ||
          String(u.phone || '').toLowerCase().includes(search) ||
          String(u.designation || '').toLowerCase().includes(search)
        );
      }

      usersList.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      return new Response(JSON.stringify({ success: true, users: usersList, data: usersList, total: usersList.length }), { headers: corsHeaders });
    }

    // 9. ADMIN ROLES ENDPOINTS

    // POST /api/roles/:id/assign (Bulk Assign Role to Users)
    if (pathname.includes('/roles/') && pathname.endsWith('/assign') && method === 'POST') {
      const parts = pathname.split('/');
      const roleId = parts[parts.length - 2];
      const { userIds } = body;

      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return new Response(JSON.stringify({ success: false, message: 'Please select at least one employee.' }), { status: 400, headers: corsHeaders });
      }

      const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
      const targetRole = rolesObj[roleId] || DEFAULT_SYSTEM_ROLES.find(r => r._id === roleId || r.code === roleId) || { _id: roleId, name: 'Custom Role', code: 'custom_role' };

      const usersObj = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      for (const uid of userIds) {
        if (usersObj[uid]) {
          const userEmail = usersObj[uid].email;
          const wasPending = usersObj[uid].status === 'PENDING_APPROVAL';
          usersObj[uid].role = targetRole._id || roleId;
          usersObj[uid].roleCode = targetRole.code;
          usersObj[uid].roleName = targetRole.name;
          if (wasPending) usersObj[uid].status = 'APPROVED';

          await setFirebaseData(`companies/${tenantKey}/users/${uid}`, usersObj[uid]);

          if (userEmail) {
            await sendLiveEmail({
              to: userEmail,
              subject: `Account Role Assigned: ${targetRole.name} | ${currentCompany.name}`,
              name: usersObj[uid].name || userEmail.split('@')[0],
              emailType: 'ACCOUNT_APPROVED',
              user: usersObj[uid],
              companyCode: tenantKey
            }, context.env).catch(err => console.warn('Role assign email error:', err));
          }
        }
      }

      return new Response(JSON.stringify({ success: true, message: `Role '${targetRole.name}' assigned to ${userIds.length} employee(s) successfully.` }), { headers: corsHeaders });
    }

    // PUT /api/roles/:id (Update Role)
    if (pathname.includes('/roles/') && method === 'PUT') {
      const roleId = pathname.split('/').pop();
      const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
      const existing = rolesObj[roleId] || {};

      if (body.name && !existing.isSystemRole) existing.name = body.name;
      if (body.description !== undefined) existing.description = body.description;
      if (body.permissions && Array.isArray(body.permissions)) existing.permissions = body.permissions;
      existing.updatedAt = new Date().toISOString();

      await setFirebaseData(`companies/${tenantKey}/roles/${roleId}`, existing);
      return new Response(JSON.stringify({ success: true, message: `Role '${existing.name || 'Custom Role'}' updated successfully.`, role: existing }), { headers: corsHeaders });
    }

    // DELETE /api/roles/:id (Delete Custom Role)
    if (pathname.includes('/roles/') && method === 'DELETE') {
      const roleId = pathname.split('/').pop();
      const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
      const targetRole = rolesObj[roleId];

      if (targetRole && targetRole.isSystemRole) {
        return new Response(JSON.stringify({ success: false, message: 'System roles are protected and cannot be deleted.' }), { status: 400, headers: corsHeaders });
      }

      // Check assigned users
      const usersObj = await getFirebaseData(`companies/${tenantKey}/users`) || {};
      const assignedUsers = Object.entries(usersObj).filter(([uid, u]) => u.role === roleId || u.roleName === targetRole?.name);

      const reassignToRoleId = body.reassignToRoleId || url.searchParams.get('reassignToRoleId');

      if (assignedUsers.length > 0 && !reassignToRoleId) {
        return new Response(JSON.stringify({
          success: false,
          requiresReassignment: true,
          userCount: assignedUsers.length,
          assignedUsers: assignedUsers.map(([uid, u]) => ({ id: uid, name: u.name || u.email })),
          message: `Role is currently assigned to ${assignedUsers.length} employee(s). Please reassign them before deleting.`
        }), { status: 400, headers: corsHeaders });
      }

      if (assignedUsers.length > 0 && reassignToRoleId) {
        const reassignRole = rolesObj[reassignToRoleId] || { name: 'Department Staff' };
        for (const [uid, u] of assignedUsers) {
          u.role = reassignToRoleId;
          u.roleName = reassignRole.name;
          await setFirebaseData(`companies/${tenantKey}/users/${uid}`, u);
        }
      }

      await deleteFirebaseData(`companies/${tenantKey}/roles/${roleId}`);
      return new Response(JSON.stringify({ success: true, message: 'Role deleted successfully.' }), { headers: corsHeaders });
    }

    // POST /api/roles (Create Role)
    if (pathname.endsWith('/roles') && method === 'POST') {
      const roleId = 'r_' + Date.now();
      const newRole = {
        _id: roleId,
        id: roleId,
        name: body.name || 'Custom Role',
        code: (body.name || 'custom_role').toLowerCase().replace(/\s+/g, '_'),
        description: body.description || '',
        permissions: body.permissions || [],
        isSystemRole: false,
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      };
      await setFirebaseData(`companies/${tenantKey}/roles/${roleId}`, newRole);
      return new Response(JSON.stringify({ success: true, message: 'Role created successfully.', role: newRole }), { headers: corsHeaders });
    }

    // GET /api/roles
    if (pathname.includes('/roles')) {
      const rolesObj = await getFirebaseData(`companies/${tenantKey}/roles`) || {};
      const usersObj = await getFirebaseData(`companies/${tenantKey}/users`) || {};

      let existingRoles = Object.entries(rolesObj).map(([id, r]) => {
        const userCount = Object.values(usersObj).filter(u => u.role === id || u.roleName === r.name || u.roleName === r.code || u.appliedRole === r.code).length;
        return {
          _id: id,
          id,
          ...r,
          userCount,
          name: r.name && !r.name.startsWith('ENC::') ? r.name : (r.code === 'admin' ? 'Company Admin' : (r.name || 'Custom Role'))
        };
      });

      const rolesList = [...existingRoles];

      for (const sysRole of DEFAULT_SYSTEM_ROLES) {
        const foundIndex = rolesList.findIndex(r => r._id === sysRole._id || r.code === sysRole.code);
        const userCount = Object.values(usersObj).filter(u => u.role === sysRole._id || u.roleName === sysRole.name || u.roleName === sysRole.code || u.appliedRole === sysRole.code).length;
        if (foundIndex === -1) {
          rolesList.push({ ...sysRole, userCount });
        } else {
          rolesList[foundIndex] = { ...sysRole, ...rolesList[foundIndex], userCount: Math.max(rolesList[foundIndex].userCount || 0, userCount) };
        }
      }

      return new Response(JSON.stringify({ success: true, roles: rolesList, data: rolesList }), { headers: corsHeaders });
    }

    // 10. GET /api/auth/me (Session Hydration)
    if (pathname.includes('/me')) {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ success: false, message: 'Unauthorized session.' }), { status: 401, headers: corsHeaders });
      }

      const token = authHeader.split(' ')[1];
      const decoded = await verifyJwt(token);
      if (!decoded) {
        return new Response(JSON.stringify({ success: false, message: 'Invalid or expired session token.' }), { status: 401, headers: corsHeaders });
      }

      const userTenantKey = decoded.companyCode || tenantKey;
      const compObj = COMPANIES_CATALOG[userTenantKey] || currentCompany;
      const usersObj = await getFirebaseData(`companies/${userTenantKey}/users`) || {};
      const rolesObj = await getFirebaseData(`companies/${userTenantKey}/roles`) || {};

      let targetUser = null;
      if (decoded.id && usersObj[decoded.id]) {
        targetUser = usersObj[decoded.id];
      } else if (decoded.email) {
        targetUser = Object.values(usersObj).find(u => u && String(u.email).toLowerCase().trim() === String(decoded.email).toLowerCase().trim());
      }

      const isAdminEmail = decoded.email && ['admin@marutidenim.com', 'admin@shriramcotfab.com', 'admin@balajipolycot.com'].includes(String(decoded.email).toLowerCase().trim());
      const isAdminUser = isAdminEmail || decoded.roleName === 'Admin' || decoded.roleCode === 'admin' || decoded.roleName === 'Company Admin' || (targetUser && (targetUser.roleCode === 'admin' || targetUser.roleName === 'Admin' || targetUser.roleName === 'Company Admin'));

      if (!isAdminUser && !targetUser) {
        return new Response(JSON.stringify({
          success: false,
          accountDeleted: true,
          message: 'Your account has been deleted by an administrator. Please re-register if required.'
        }), { status: 401, headers: corsHeaders });
      }

      if (!isAdminUser && targetUser && (targetUser.status === 'INACTIVE' || targetUser.status === 'DEACTIVATED' || targetUser.status === 'REJECTED')) {
        return new Response(JSON.stringify({
          success: false,
          accountDeactivated: true,
          status: targetUser.status,
          message: 'Your account has been deactivated by an administrator. Contact support to restore access.'
        }), { status: 403, headers: corsHeaders });
      }

      let roleCode = isAdminUser ? 'admin' : (decoded.roleCode || 'department_staff');
      let roleName = isAdminUser ? 'Company Admin' : (decoded.roleName || 'Department Staff');
      let permissions = isAdminUser ? ['*'] : ['dashboard:view', 'gatepass:view', 'gatepass:create', 'masterdata:view', 'reports:view'];

      if (!isAdminUser && targetUser) {
        roleCode = targetUser.roleCode || targetUser.appliedRole || roleCode;
        roleName = targetUser.roleName || ROLE_NAMES_MAP[roleCode] || roleName;
        if (targetUser.role && rolesObj[targetUser.role] && rolesObj[targetUser.role].permissions) {
          permissions = rolesObj[targetUser.role].permissions;
        } else {
          const sysRole = DEFAULT_SYSTEM_ROLES.find(r => r.code === roleCode || r._id === targetUser.role);
          if (sysRole && sysRole.permissions) permissions = sysRole.permissions;
        }
      }

      return new Response(JSON.stringify({
        success: true,
        user: {
          _id: targetUser?._id || decoded.id || 'usr_me',
          name: targetUser?.name || (isAdminUser ? compObj.adminName : (decoded.email ? decoded.email.split('@')[0] : 'User')),
          email: decoded.email || targetUser?.email || compObj.adminEmail,
          department: targetUser?.department || (isAdminUser ? 'Administration' : ''),
          designation: targetUser?.designation || (isAdminUser ? 'Company Admin' : ''),
          phone: targetUser?.phone || '',
          roleName,
          roleCode,
          role: { code: roleCode, name: roleName, permissions },
          permissions,
          status: targetUser?.status || 'APPROVED',
          companyCode: userTenantKey,
          company: compObj
        }
      }), { headers: corsHeaders });
    }

    // 11. GET /api/dashboard/overview & metrics
    if (pathname.includes('/dashboard')) {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
      const usersObj = await getFirebaseData(`companies/${tenantKey}/users`) || {};

      const rawPassesList = Object.entries(passesObj).map(([id, p]) => ({ _id: id, id, ...p }));
      const activeInwardsList = Object.entries(inwardsObj)
        .map(([id, m]) => ({ _id: id, id, ...m }))
        .filter(m => String(m.status || '').toUpperCase() !== 'CANCELLED');

      // Build rate map across all active inwards
      const inwardRateMap = {};
      activeInwardsList.forEach(m => {
        (m.items || []).forEach(it => {
          const r = Number(it.rate || 0);
          if (r > 0) {
            if (it.originalItemId) inwardRateMap[String(it.originalItemId)] = r;
            if (it.description) inwardRateMap[it.description.toLowerCase().trim()] = r;
          }
        });
      });

      // Recalculate each Gate Pass with live inward matching
      const dynamicPasses = rawPassesList.map(p => {
        const passNum = String(p.gatePassNumber || p.passNumber || p.passNo || p._id).trim().toLowerCase();
        const inwsForPass = activeInwardsList.filter(m => {
          const mGp = String(m.gatePassNumber || m.gatePassNo || '').trim().toLowerCase();
          return mGp === passNum || m.gatePassId === p._id;
        });

        const isReturnable = (p.passType || p.gatePassType || 'Returnable') === 'Returnable';
        const rawItems = Array.isArray(p.items) ? p.items : [];
        let totalReturnableQty = 0;
        let totalReturnedQty = 0;

        rawItems.forEach(it => {
          const orig = Number(it.originalQuantity ?? it.quantity ?? 0);
          const itDesc = (it.description || '').trim().toLowerCase();
          const itId = it._id || it.id;
          const isItemRet = it.returnable !== false || isReturnable;

          if (isItemRet) {
            totalReturnableQty += orig;
            let recThis = 0;
            inwsForPass.forEach(inw => {
              (inw.items || []).forEach(inwIt => {
                const inwDesc = (inwIt.description || '').trim().toLowerCase();
                const inwId = inwIt.originalItemId || inwIt.gatePassItemId || inwIt._id || inwIt.id;
                let isMatch = false;
                if (itId && inwId && String(itId) === String(inwId)) isMatch = true;
                else if (itDesc && inwDesc && itDesc === inwDesc) isMatch = true;
                if (isMatch) {
                  recThis += Number(inwIt.receivedQuantity ?? inwIt.receiveQty ?? 0);
                }
              });
            });
            totalReturnedQty += Math.min(orig, recThis);
          }
        });

        const totalPendingQty = Math.max(0, totalReturnableQty - totalReturnedQty);
        let returnStatus = 'NO_INWARD';
        if (String(p.gatePassStatus || '').toUpperCase() === 'CANCELLED' || String(p.status || '').toLowerCase() === 'cancelled') {
          returnStatus = 'CANCELLED';
        } else if (totalReturnableQty === 0) {
          returnStatus = 'NO_INWARD';
        } else if (totalPendingQty === 0 && totalReturnableQty > 0) {
          returnStatus = 'FULLY_RETURNED';
        } else if (totalReturnedQty > 0) {
          returnStatus = 'PARTIALLY_RETURNED';
        } else {
          returnStatus = inwsForPass.length > 0 ? 'PARTIALLY_RETURNED' : 'PENDING';
        }

        const isClosed = returnStatus === 'FULLY_RETURNED' || String(p.gatePassStatus || '').toUpperCase() === 'CLOSED' || p.isClosed === true;
        const gatePassStatus = returnStatus === 'CANCELLED' ? 'CANCELLED' : (isClosed ? 'CLOSED' : (p.gatePassStatus || 'OPEN'));

        return {
          ...p,
          returnStatus,
          gatePassStatus,
          isClosed,
          totalReturnableQty,
          totalReturnedQty,
          totalPendingQty,
          receiptCount: inwsForPass.length
        };
      });

      const totalGatePasses = dynamicPasses.length;
      const pendingGatePasses = dynamicPasses.filter(p => p.approvalStatus === 'Pending' || p.status === 'PENDING').length;
      const approvedGatePasses = dynamicPasses.filter(p => p.approvalStatus === 'Approved' || p.status === 'APPROVED').length;
      const materialCurrentlyOut = dynamicPasses.filter(p => p.totalPendingQty > 0 && p.gatePassStatus !== 'CANCELLED').length;
      const fullyReturnedClosed = dynamicPasses.filter(p => p.gatePassStatus === 'CLOSED' || p.returnStatus === 'FULLY_RETURNED').length;

      const formattedRecentPasses = dynamicPasses.slice(-5).reverse().map(p => {
        const partyName = p.companyName || p.partyName || p.vendorName || 'N/A';
        const passNum = p.gatePassNumber || p.passNumber || p.passNo || (p._id ? `GP-${String(p._id).slice(-4).toUpperCase()}` : 'GP-1001');
        const itemDescs = Array.isArray(p.items) ? p.items.map(i => i.description).filter(Boolean).join(', ') : '';
        return {
          ...p,
          _id: p._id,
          id: p._id,
          gatePassNumber: passNum,
          passNumber: passNum,
          date: p.date || p.createdAt || new Date().toISOString(),
          companyName: partyName,
          partyName: partyName,
          itemsSummary: p.itemsSummary || itemDescs || 'Material Items',
          passType: p.passType || p.type || 'Returnable',
          approvalStatus: p.approvalStatus || (p.gatePassStatus === 'CANCELLED' ? 'Cancelled' : 'Approved'),
          gatePassStatus: p.gatePassStatus,
          returnStatus: p.returnStatus
        };
      });

      const formattedRecentInwards = activeInwardsList.slice(-5).reverse().map(mi => {
        const items = Array.isArray(mi.items) ? mi.items : [];
        const recQty = items.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0);
        const itemsSummary = items.map(it => it.description).filter(Boolean).join(', ') || 'Returned Materials';
        let calcGrand = 0;
        items.forEach(it => {
          const q = Number(it.receivedQuantity ?? it.receiveQty ?? 0);
          const r = Number(it.rate > 0 ? it.rate : (inwardRateMap[it.description?.toLowerCase().trim()] || 0));
          const tax = Number(it.taxableAmount ?? (q * r));
          const gstPct = Number(it.gstPercentage ?? 18);
          const gst = Number(it.gstAmount ?? (tax * gstPct / 100));
          calcGrand += Number(it.totalAmount ?? (tax + gst));
        });
        const grandTotal = Number(mi.grandTotal) > 0 ? Number(mi.grandTotal) : Math.round(calcGrand * 100) / 100;

        return {
          ...mi,
          _id: mi._id || mi.id,
          id: mi._id || mi.id,
          inwardNumber: mi.inwardNumber || mi.inwardNo || 'INW',
          gatePassNumber: mi.gatePassNumber || mi.gatePassNo || '-',
          inwardDate: mi.inwardDate || mi.createdAt,
          partyName: mi.partyName || mi.vendorName || '-',
          itemsSummary,
          receivedQuantity: recQty,
          grandTotal
        };
      });

      const formattedActionRequired = dynamicPasses.filter(p => 
        p.approvalStatus === 'Pending' || 
        (p.gatePassStatus === 'OPEN' && p.totalPendingQty > 0)
      ).slice(0, 5).map(p => {
        const partyName = p.companyName || p.partyName || p.vendorName || 'N/A';
        const passNum = p.gatePassNumber || p.passNumber || p.passNo || (p._id ? `GP-${String(p._id).slice(-4).toUpperCase()}` : 'GP-1001');
        const isPendingApproval = p.approvalStatus === 'Pending';
        const isPartiallyReturned = p.returnStatus === 'PARTIALLY_RETURNED';

        return {
          _id: p._id,
          id: p._id,
          refNumber: passNum,
          gatePassNumber: passNum,
          partyName: partyName,
          companyName: partyName,
          description: isPendingApproval 
            ? `Gate pass created for ${partyName} awaiting approval`
            : isPartiallyReturned
            ? `Material partially returned — remaining ${p.totalPendingQty} items pending inward`
            : `Pending material inward return action (${p.totalPendingQty} items)`,
          priority: isPartiallyReturned ? 'CRITICAL' : isPendingApproval ? 'HIGH' : 'MEDIUM',
          category: isPendingApproval ? 'PENDING_APPROVAL' : 'PENDING_RETURN',
          targetUrl: isPendingApproval ? '/gate-pass/manage' : '/material-inward',
          requestedBy: p.requestedBy || p.employeeName || p.createdBy || 'Staff Member',
          department: p.department || 'Operations',
          type: p.passType || p.type || 'Returnable',
          createdAt: p.createdAt || p.date || new Date().toISOString(),
          status: p.approvalStatus || 'Pending'
        };
      });

      const overviewData = {
        summary: {
          totalGatePasses,
          pendingGatePasses,
          approvedGatePasses,
          materialCurrentlyOut,
          fullyReturnedClosed,
          totalInwardEntries: activeInwardsList.length,
          totalUsers: Object.keys(usersObj).length
        },
        statusDistribution: [
          { name: 'Pending Approval', value: pendingGatePasses, color: '#7C3AED' },
          { name: 'Approved Passes', value: approvedGatePasses, color: '#0EA5E9' },
          { name: 'Pending Return / Out', value: materialCurrentlyOut, color: '#F59E0B' },
          { name: 'Closed / Returned', value: fullyReturnedClosed, color: '#10B981' }
        ],
        recentGatePasses: formattedRecentPasses,
        recentInwards: formattedRecentInwards,
        overdueReturns: dynamicPasses.filter(p => p.totalPendingQty > 0 && p.gatePassStatus !== 'CLOSED' && p.gatePassStatus !== 'CANCELLED').slice(0, 5),
        actionRequired: formattedActionRequired,
        recentActivity: dynamicPasses.slice(-5).reverse().map(p => ({
          _id: p._id,
          title: `Gate Pass ${p.gatePassNumber || p.passNumber || p.passNo || ''} - ${p.passType || p.type || 'Standard'}`,
          description: `For ${p.companyName || p.partyName || p.vendorName || 'Party'} (${p.department || 'Operations'})`,
          timestamp: p.createdAt || p.date || new Date().toISOString(),
          type: 'GATE_PASS'
        }))
      };

      return new Response(JSON.stringify({ success: true, data: overviewData }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 12. MASTER DATA: VENDORS ENDPOINTS (/api/master-data/vendors)
    // ---------------------------------------------------------

    // GET /api/master-data/vendors/active
    if (pathname.includes('/master-data/vendors/active')) {
      const vendorsObj = await getFirebaseData(`companies/${tenantKey}/master_vendors`) || {};
      const activeVendors = Object.entries(vendorsObj)
        .map(([id, v]) => ({ _id: id, id, ...v }))
        .filter(v => v.status === 'ACTIVE');
      return new Response(JSON.stringify({ success: true, data: activeVendors }), { headers: corsHeaders });
    }

    // GET /api/master-data/vendors/export/excel
    if (pathname.includes('/master-data/vendors/export')) {
      const vendorsObj = await getFirebaseData(`companies/${tenantKey}/master_vendors`) || {};
      const vendorsList = Object.entries(vendorsObj).map(([id, v]) => ({ _id: id, id, ...v }));
      return new Response(JSON.stringify({ success: true, data: vendorsList }), { headers: corsHeaders });
    }

    // DELETE /api/master-data/vendors/:id
    if (pathname.includes('/master-data/vendors/') && method === 'DELETE') {
      const vendorId = pathname.split('/').pop();
      await deleteFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`);
      return new Response(JSON.stringify({ success: true, message: 'Vendor master record deleted successfully.' }), { headers: corsHeaders });
    }

    // PATCH /api/master-data/vendors/:id/status
    if (pathname.includes('/master-data/vendors/') && pathname.endsWith('/status') && method === 'PATCH') {
      const parts = pathname.split('/');
      const vendorId = parts[parts.length - 2];
      const existing = await getFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`) || {};
      existing.status = (body.status || 'ACTIVE').toUpperCase();
      existing.updatedAt = new Date().toISOString();
      await setFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`, existing);
      return new Response(JSON.stringify({ success: true, message: `Vendor status updated to ${existing.status}.`, data: existing }), { headers: corsHeaders });
    }

    // GET /api/master-data/vendors/:id
    if (pathname.includes('/master-data/vendors/') && method === 'GET' && !pathname.endsWith('/vendors') && !pathname.endsWith('/active')) {
      const vendorId = pathname.split('/').pop();
      const vendor = await getFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`);
      if (!vendor) {
        return new Response(JSON.stringify({ success: false, message: 'Vendor record not found.' }), { status: 404, headers: corsHeaders });
      }
      return new Response(JSON.stringify({ success: true, data: { _id: vendorId, id: vendorId, ...vendor } }), { headers: corsHeaders });
    }

    // PUT /api/master-data/vendors/:id
    if (pathname.includes('/master-data/vendors/') && method === 'PUT') {
      const vendorId = pathname.split('/').pop();
      const existing = await getFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`) || {};
      const updated = { ...existing, ...body, updatedAt: new Date().toISOString() };
      await setFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`, updated);
      return new Response(JSON.stringify({ success: true, message: 'Vendor record updated successfully.', data: updated }), { headers: corsHeaders });
    }

    // POST /api/master-data/vendors
    if (pathname.includes('/master-data/vendors') && method === 'POST') {
      const { vendorName, address = '', city = '', pincode = '', gstin = '', panCard = '', status = 'ACTIVE' } = body;
      if (!vendorName || !vendorName.trim()) {
        return new Response(JSON.stringify({ success: false, message: 'Vendor name is required.' }), { status: 400, headers: corsHeaders });
      }

      const vendorsObj = await getFirebaseData(`companies/${tenantKey}/master_vendors`) || {};
      const existingList = Object.entries(vendorsObj).map(([id, v]) => ({ _id: id, id, ...v }));

      const normName = String(vendorName).trim().toLowerCase();
      const duplicate = existingList.find(v => v.vendorName && String(v.vendorName).trim().toLowerCase() === normName);

      if (duplicate) {
        if (duplicate.status === 'INACTIVE') {
          duplicate.status = 'ACTIVE';
          duplicate.updatedAt = new Date().toISOString();
          await setFirebaseData(`companies/${tenantKey}/master_vendors/${duplicate._id}`, duplicate);
          return new Response(JSON.stringify({ success: true, message: `Vendor "${duplicate.vendorName}" reactivated successfully.`, data: duplicate }), { headers: corsHeaders });
        }
        return new Response(JSON.stringify({ success: false, message: `Vendor "${duplicate.vendorName}" (${duplicate.vendorCode || ''}) already exists.` }), { status: 400, headers: corsHeaders });
      }

      const vendorId = 'v_' + Date.now();
      const vendorCode = body.vendorCode || `VEN-${String(existingList.length + 1).padStart(4, '0')}`;

      const newVendor = {
        _id: vendorId,
        id: vendorId,
        vendorCode,
        vendorName: String(vendorName).trim(),
        address: String(address).trim(),
        city: String(city).trim(),
        pincode: String(pincode).trim(),
        gstin: String(gstin).trim().toUpperCase(),
        panCard: String(panCard).trim().toUpperCase(),
        status: status.toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        createdBy: body.createdBy || 'Admin',
        createdAt: new Date().toISOString()
      };

      await setFirebaseData(`companies/${tenantKey}/master_vendors/${vendorId}`, newVendor);
      return new Response(JSON.stringify({ success: true, message: 'Vendor master record created successfully.', data: newVendor }), { headers: corsHeaders });
    }

    // GET /api/master-data/vendors
    if (pathname.includes('/master-data/vendors')) {
      const vendorsObj = await getFirebaseData(`companies/${tenantKey}/master_vendors`) || {};
      const vendorsList = Object.entries(vendorsObj).map(([id, v]) => ({ _id: id, id, ...v }));
      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const statusFilter = (url.searchParams.get('status') || 'ALL').toUpperCase();

      let filtered = vendorsList;
      if (statusFilter !== 'ALL') {
        filtered = filtered.filter(v => v.status === statusFilter);
      }
      if (search) {
        filtered = filtered.filter(v => 
          (v.vendorName && v.vendorName.toLowerCase().includes(search)) ||
          (v.vendorCode && v.vendorCode.toLowerCase().includes(search)) ||
          (v.city && v.city.toLowerCase().includes(search))
        );
      }

      return new Response(JSON.stringify({
        success: true,
        data: filtered,
        vendors: filtered,
        pagination: { totalItems: filtered.length, totalPages: 1, currentPage: 1, limit: filtered.length || 10 }
      }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 13. MASTER DATA: ITEMS ENDPOINTS (/api/master-data/items)
    // ---------------------------------------------------------

    // GET /api/master-data/items/active
    if (pathname.includes('/master-data/items/active')) {
      const itemsObj = await getFirebaseData(`companies/${tenantKey}/master_items`) || {};
      const activeItems = Object.entries(itemsObj)
        .map(([id, item]) => ({ _id: id, id, ...item }))
        .filter(item => item.status === 'ACTIVE');
      return new Response(JSON.stringify({ success: true, data: activeItems }), { headers: corsHeaders });
    }

    // GET /api/master-data/items/export
    if (pathname.includes('/master-data/items/export')) {
      const itemsObj = await getFirebaseData(`companies/${tenantKey}/master_items`) || {};
      const itemsList = Object.entries(itemsObj).map(([id, item]) => ({ _id: id, id, ...item }));
      return new Response(JSON.stringify({ success: true, data: itemsList }), { headers: corsHeaders });
    }

    // DELETE /api/master-data/items/:id
    if (pathname.includes('/master-data/items/') && method === 'DELETE') {
      const itemId = pathname.split('/').pop();
      await deleteFirebaseData(`companies/${tenantKey}/master_items/${itemId}`);
      return new Response(JSON.stringify({ success: true, message: 'Item master record deleted successfully.' }), { headers: corsHeaders });
    }

    // PATCH /api/master-data/items/:id/status
    if (pathname.includes('/master-data/items/') && pathname.endsWith('/status') && method === 'PATCH') {
      const parts = pathname.split('/');
      const itemId = parts[parts.length - 2];
      const existing = await getFirebaseData(`companies/${tenantKey}/master_items/${itemId}`) || {};
      existing.status = (body.status || 'ACTIVE').toUpperCase();
      existing.updatedAt = new Date().toISOString();
      await setFirebaseData(`companies/${tenantKey}/master_items/${itemId}`, existing);
      return new Response(JSON.stringify({ success: true, message: `Item status updated to ${existing.status}.`, data: existing }), { headers: corsHeaders });
    }

    // GET /api/master-data/items/:id
    if (pathname.includes('/master-data/items/') && method === 'GET' && !pathname.endsWith('/items') && !pathname.endsWith('/active')) {
      const itemId = pathname.split('/').pop();
      const item = await getFirebaseData(`companies/${tenantKey}/master_items/${itemId}`);
      if (!item) {
        return new Response(JSON.stringify({ success: false, message: 'Item record not found.' }), { status: 404, headers: corsHeaders });
      }
      return new Response(JSON.stringify({ success: true, data: { _id: itemId, id: itemId, ...item } }), { headers: corsHeaders });
    }

    // PUT /api/master-data/items/:id
    if (pathname.includes('/master-data/items/') && method === 'PUT') {
      const itemId = pathname.split('/').pop();
      const existing = await getFirebaseData(`companies/${tenantKey}/master_items/${itemId}`) || {};
      const updated = { ...existing, ...body, updatedAt: new Date().toISOString() };
      await setFirebaseData(`companies/${tenantKey}/master_items/${itemId}`, updated);
      return new Response(JSON.stringify({ success: true, message: 'Item record updated successfully.', data: updated }), { headers: corsHeaders });
    }

    // POST /api/master-data/items/import
    if (pathname.includes('/master-data/items/import') && method === 'POST') {
      const itemsToImport = body.items || [];
      let importedCount = 0;
      for (const itemData of itemsToImport) {
        if (itemData.description && (itemData.uom || itemData.um)) {
          const itemId = 'itm_' + Date.now() + Math.random().toString(36).substr(2, 4);
          await setFirebaseData(`companies/${tenantKey}/master_items/${itemId}`, {
            _id: itemId,
            id: itemId,
            itemCode: itemData.itemCode || `ITEM-${Date.now().toString().slice(-4)}`,
            description: itemData.description,
            um: itemData.uom || itemData.um || 'Nos',
            status: 'ACTIVE',
            createdAt: new Date().toISOString()
          });
          importedCount++;
        }
      }
      return new Response(JSON.stringify({ success: true, message: `Successfully imported ${importedCount} item(s).` }), { headers: corsHeaders });
    }

    // POST /api/master-data/items
    if (pathname.includes('/master-data/items') && method === 'POST') {
      const { description, um, status = 'ACTIVE' } = body;
      if (!description || !description.trim()) {
        return new Response(JSON.stringify({ success: false, message: 'Item description is required.' }), { status: 400, headers: corsHeaders });
      }
      if (!um || !um.trim()) {
        return new Response(JSON.stringify({ success: false, message: 'Unit of measurement (UM) is required.' }), { status: 400, headers: corsHeaders });
      }

      const itemsObj = await getFirebaseData(`companies/${tenantKey}/master_items`) || {};
      const existingList = Object.entries(itemsObj).map(([id, i]) => ({ _id: id, id, ...i }));

      const itemId = 'itm_' + Date.now();
      const itemCode = body.itemCode || `ITEM-${String(existingList.length + 1).padStart(4, '0')}`;

      const newItem = {
        _id: itemId,
        id: itemId,
        itemCode,
        description: String(description).trim(),
        um: String(um).trim(),
        status: status.toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        createdBy: body.createdBy || 'Admin',
        createdAt: new Date().toISOString()
      };

      await setFirebaseData(`companies/${tenantKey}/master_items/${itemId}`, newItem);
      return new Response(JSON.stringify({ success: true, message: 'Item master record created successfully.', data: newItem }), { headers: corsHeaders });
    }

    // GET /api/master-data/items
    if (pathname.includes('/master-data/items')) {
      const itemsObj = await getFirebaseData(`companies/${tenantKey}/master_items`) || {};
      const itemsList = Object.entries(itemsObj).map(([id, i]) => ({ _id: id, id, ...i }));
      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const statusFilter = (url.searchParams.get('status') || 'ALL').toUpperCase();

      let filtered = itemsList;
      if (statusFilter !== 'ALL') {
        filtered = filtered.filter(i => i.status === statusFilter);
      }
      if (search) {
        filtered = filtered.filter(i => 
          (i.description && i.description.toLowerCase().includes(search)) ||
          (i.itemCode && i.itemCode.toLowerCase().includes(search)) ||
          (i.um && i.um.toLowerCase().includes(search))
        );
      }

      return new Response(JSON.stringify({
        success: true,
        data: filtered,
        items: filtered,
        pagination: { totalItems: filtered.length, totalPages: 1, currentPage: 1, limit: filtered.length || 10 }
      }), { headers: corsHeaders });
    }

    // Audit log route fallback
    if (pathname.includes('/master-data/audit/')) {
      return new Response(JSON.stringify({ success: true, data: [] }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 14. GATE PASS ENDPOINTS (/api/gate-passes)
    // ---------------------------------------------------------

    // GET /api/gate-passes/next-number
    if (pathname.includes('/gate-passes/next-number')) {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const count = Object.keys(passesObj).length;
      const nextNumber = `GP-${String(count + 1001).padStart(5, '0')}`;
      return new Response(JSON.stringify({ success: true, nextNumber, nextPassNo: nextNumber, gatePassNumber: nextNumber }), { headers: corsHeaders });
    }

    // GET /api/gate-passes/:id/lock-state
    if (pathname.includes('/gate-passes/') && pathname.endsWith('/lock-state')) {
      const parts = pathname.split('/');
      const passId = parts[parts.length - 2];
      const pass = await getFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`);
      return new Response(JSON.stringify({ success: true, isLocked: false, status: pass?.status || 'PENDING' }), { headers: corsHeaders });
    }

    // PUT /api/gate-passes/:id/approve
    if (pathname.includes('/gate-passes/') && pathname.endsWith('/approve') && method === 'PUT') {
      const parts = pathname.split('/');
      const passId = parts[parts.length - 2];
      const pass = await getFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`) || {};
      pass.status = 'APPROVED';
      pass.approvalStatus = 'Approved';
      pass.gatePassStatus = 'APPROVED';
      pass.approvedBy = body.approvedBy || 'Store Manager';
      pass.approvedByDesignation = body.approvedByDesignation || '';
      pass.approvedAt = new Date().toISOString();
      await setFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`, pass);

      const passNumber = pass.gatePassNumber || pass.passNumber || pass.passNo || passId;
      const party = pass.companyName || pass.partyName || pass.vendorName || 'Vendor';

      await recordAuditLog(tenantKey, {
        action: 'APPROVE',
        module: 'GATE_PASS',
        description: `Gate Pass ${passNumber} approved by ${pass.approvedBy}`,
        target: passNumber,
        user: pass.approvedBy
      });

      await recordNotification(tenantKey, {
        title: 'Gate Pass Approved',
        message: `Gate Pass ${passNumber} for ${party} has been approved and is now active for Material Inward.`,
        type: 'GATE_PASS_APPROVED',
        category: 'GATE_PASS',
        priority: 'HIGH',
        actionUrl: '/material-inward'
      });

      return new Response(JSON.stringify({ success: true, message: 'Gate pass approved successfully.', data: pass }), { headers: corsHeaders });
    }

    // PUT /api/gate-passes/:id/cancel
    if (pathname.includes('/gate-passes/') && pathname.endsWith('/cancel') && method === 'PUT') {
      const parts = pathname.split('/');
      const passId = parts[parts.length - 2];
      const pass = await getFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`) || {};
      pass.status = 'CANCELLED';
      pass.gatePassStatus = 'CANCELLED';
      pass.cancelledBy = body.cancelledBy || 'User';
      pass.cancelledAt = new Date().toISOString();
      pass.cancelReason = body.cancelReason || '';
      await setFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`, pass);

      const passNumber = pass.gatePassNumber || pass.passNumber || pass.passNo || passId;
      await recordAuditLog(tenantKey, {
        action: 'CANCEL',
        module: 'GATE_PASS',
        description: `Gate Pass ${passNumber} cancelled by ${pass.cancelledBy}: ${pass.cancelReason || 'Cancelled by staff'}`,
        target: passNumber,
        user: pass.cancelledBy
      });

      await recordNotification(tenantKey, {
        title: 'Gate Pass Cancelled',
        message: `Gate Pass ${passNumber} has been cancelled.`,
        type: 'GATE_PASS_CANCELLED',
        category: 'GATE_PASS',
        priority: 'MEDIUM',
        actionUrl: '/gate-pass/manage'
      });

      return new Response(JSON.stringify({ success: true, message: 'Gate pass cancelled.', data: pass }), { headers: corsHeaders });
    }

    // DELETE /api/gate-passes/:id
    if (pathname.includes('/gate-passes/') && method === 'DELETE') {
      const passId = pathname.split('/').pop();
      await deleteFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`);
      return new Response(JSON.stringify({ success: true, message: 'Gate pass deleted successfully.' }), { headers: corsHeaders });
    }

    // GET /api/gate-passes/:id
    if (pathname.includes('/gate-passes/') && method === 'GET' && !pathname.endsWith('/gate-passes') && !pathname.endsWith('/next-number')) {
      const passId = pathname.split('/').pop();
      const pass = await getFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`);
      if (!pass) {
        return new Response(JSON.stringify({ success: false, message: 'Gate pass not found.' }), { status: 404, headers: corsHeaders });
      }
      const passNum = pass.gatePassNumber || pass.passNumber || pass.passNo || passId;
      return new Response(JSON.stringify({ success: true, data: { _id: passId, id: passId, gatePassNumber: passNum, passNumber: passNum, passNo: passNum, ...pass } }), { headers: corsHeaders });
    }

    // PUT /api/gate-passes/:id
    if (pathname.includes('/gate-passes/') && method === 'PUT') {
      const passId = pathname.split('/').pop();
      const existing = await getFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`) || {};
      const updated = {
        ...existing,
        ...body,
        companyName: body.companyName || body.vendorName || existing.companyName || existing.vendorName || '',
        vendorName: body.vendorName || body.companyName || existing.vendorName || existing.companyName || '',
        partyName: body.companyName || body.vendorName || existing.partyName || '',
        updatedAt: new Date().toISOString()
      };
      await setFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`, updated);
      return new Response(JSON.stringify({ success: true, message: 'Gate pass updated successfully.', data: updated }), { headers: corsHeaders });
    }

    // POST /api/gate-passes
    if (pathname.includes('/gate-passes') && method === 'POST') {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const count = Object.keys(passesObj).length;
      const passId = 'gp_' + Date.now();
      const passNumber = body.gatePassNumber || body.passNumber || body.passNo || `GP-${String(count + 1001).padStart(5, '0')}`;
      const compName = body.companyName || body.vendorName || body.vendor || body.partyName || '';

      const newPass = {
        _id: passId,
        id: passId,
        gatePassNumber: passNumber,
        passNumber,
        passNo: passNumber,
        type: body.type || body.passType || 'Returnable',
        passType: body.passType || body.type || 'Returnable',
        department: body.department || 'Operations',
        companyName: compName,
        vendorName: compName,
        partyName: compName,
        vendorId: body.vendorId || '',
        vendorCode: body.vendorCode || '',
        vendorAddress: body.vendorAddress || '',
        vendorCity: body.vendorCity || '',
        vendorPincode: body.vendorPincode || '',
        vendorGstin: body.vendorGstin || '',
        vendorPanCard: body.vendorPanCard || '',
        items: body.items || [],
        vehicleNumber: body.vehicleNumber || body.vehicleNo || '',
        vehicleNo: body.vehicleNo || body.vehicleNumber || '',
        driverName: body.driverName || '',
        requestedBy: body.requestedBy || body.createdBy || body.employeeName || 'Staff Member',
        createdBy: body.createdBy || body.requestedBy || 'Staff Member',
        createdByDesignation: body.createdByDesignation || '',
        remarks: body.remarks || body.purpose || '',
        purpose: body.purpose || body.remarks || '',
        status: body.status || 'PENDING',
        approvalStatus: 'Pending',
        companyCode: tenantKey,
        createdAt: new Date().toISOString()
      };

      await setFirebaseData(`companies/${tenantKey}/gate_passes/${passId}`, newPass);

      await recordAuditLog(tenantKey, {
        action: 'CREATE',
        module: 'GATE_PASS',
        description: `Gate Pass ${passNumber} created for ${compName || 'Party'} (${newPass.type})`,
        target: passNumber,
        user: newPass.requestedBy
      });

      await recordNotification(tenantKey, {
        title: 'New Gate Pass Created',
        message: `Gate Pass ${passNumber} (${newPass.type}) created by ${newPass.requestedBy} awaiting approval.`,
        type: 'GATE_PASS_CREATED',
        category: 'GATE_PASS',
        priority: 'MEDIUM',
        actionUrl: '/gate-pass/manage'
      });

      return new Response(JSON.stringify({ success: true, message: 'Gate pass created successfully.', data: newPass, gatePass: newPass }), { headers: corsHeaders });
    }

    // GET /api/gate-passes
    if (pathname.includes('/gate-passes')) {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const passesList = Object.entries(passesObj).map(([id, p]) => {
        const gpNum = p.gatePassNumber || p.passNumber || p.passNo || id;
        return {
          _id: id,
          id,
          ...p,
          gatePassNumber: gpNum,
          passNumber: gpNum,
          passNo: gpNum
        };
      });

      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const rawType = (url.searchParams.get('type') || url.searchParams.get('passType') || 'ALL').toUpperCase();
      const rawStatus = (url.searchParams.get('status') || 'ALL').toUpperCase();

      let filtered = passesList;
      if (rawType !== 'ALL') {
        filtered = filtered.filter(p => {
          const t1 = String(p.type || '').toUpperCase();
          const t2 = String(p.passType || '').toUpperCase();
          return t1 === rawType || t2 === rawType;
        });
      }
      if (rawStatus !== 'ALL') {
        filtered = filtered.filter(p => {
          const s1 = String(p.status || '').toUpperCase();
          const s2 = String(p.approvalStatus || '').toUpperCase();
          const s3 = String(p.gatePassStatus || '').toUpperCase();
          return s1 === rawStatus || s2 === rawStatus || s3 === rawStatus;
        });
      }
      if (search) {
        filtered = filtered.filter(p =>
          (p.passNumber && p.passNumber.toLowerCase().includes(search)) ||
          (p.vendorName && p.vendorName.toLowerCase().includes(search)) ||
          (p.companyName && p.companyName.toLowerCase().includes(search)) ||
          (p.department && p.department.toLowerCase().includes(search)) ||
          (p.requestedBy && p.requestedBy.toLowerCase().includes(search))
        );
      }

      return new Response(JSON.stringify({
        success: true,
        data: filtered,
        passes: filtered,
        gatePasses: filtered,
        pagination: { totalItems: filtered.length, totalPages: 1, currentPage: 1, limit: filtered.length || 10 }
      }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 15. MATERIAL INWARD ENDPOINTS (/api/material-inward)
    // ---------------------------------------------------------

    // GET /api/material-inward/manage/gate-pass/:id/history
    if (pathname.includes('/material-inward/manage/gate-pass/') && pathname.endsWith('/history')) {
      const parts = pathname.split('/');
      const gpIdOrNum = decodeURIComponent(parts[parts.length - 2]).toLowerCase().trim();
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};

      let targetPass = null;
      let targetPassId = null;
      for (const [id, p] of Object.entries(passesObj)) {
        const num = String(p.gatePassNumber || p.passNumber || p.passNo || id).toLowerCase().trim();
        if (num === gpIdOrNum || id.toLowerCase().trim() === gpIdOrNum) {
          targetPass = p;
          targetPassId = id;
          break;
        }
      }

      const passNumber = targetPass ? (targetPass.gatePassNumber || targetPass.passNumber || targetPass.passNo || targetPassId) : gpIdOrNum;
      const matchingReceipts = Object.entries(inwardsObj)
        .map(([id, m]) => ({ _id: id, id, ...m }))
        .filter(m => {
          const mGp = String(m.gatePassNumber || m.gatePassNo || '').toLowerCase().trim();
          const mGpId = String(m.gatePassId || '').toLowerCase().trim();
          return mGp === String(passNumber).toLowerCase().trim() || (targetPassId && mGpId === String(targetPassId).toLowerCase().trim());
        })
        .sort((a, b) => new Date(a.inwardDate || a.createdAt || 0) - new Date(b.inwardDate || b.createdAt || 0));

      const timeline = [];

      if (targetPass) {
        timeline.push({
          id: 'gp-created',
          type: 'GATE_PASS_CREATED',
          title: `Gate Pass Created (${passNumber})`,
          description: `Issued to ${targetPass.partyName || targetPass.companyName || 'Vendor'} by ${targetPass.createdBy || 'Staff'}`,
          user: targetPass.createdBy || 'Staff',
          timestamp: targetPass.createdAt || targetPass.date,
          badgeColor: 'blue'
        });

        if (targetPass.approvedAt || targetPass.approvalStatus === 'Approved') {
          timeline.push({
            id: 'gp-approved',
            type: 'GATE_PASS_APPROVED',
            title: `Gate Pass Approved`,
            description: `Approved by ${targetPass.approvedBy || 'Store Manager'}${targetPass.approvedByDesignation ? ` (${targetPass.approvedByDesignation})` : ''}`,
            user: targetPass.approvedBy || 'Store Manager',
            timestamp: targetPass.approvedAt || targetPass.createdAt,
            badgeColor: 'emerald'
          });
        }
      }

      matchingReceipts.forEach((r, idx) => {
        const itemsCount = Array.isArray(r.items) ? r.items.length : 0;
        const totalQty = Array.isArray(r.items) ? r.items.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0) : 0;
        const mirNumber = r.inwardNumber || r.inwardNo || `MIR-${idx + 1}`;

        timeline.push({
          id: `inw-created-${r._id}`,
          type: 'INWARD_CREATED',
          title: `Material Inward Logged (${mirNumber})`,
          description: `Received ${totalQty} units across ${itemsCount} items. Gate Entry: ${r.gateEntryNumber || 'N/A'}, Challan: ${r.challanInvoiceNumber || 'N/A'}. Total: ₹${(r.grandTotal || 0).toLocaleString('en-IN')}`,
          user: r.createdBy || r.receivedBy || 'Store Executive',
          timestamp: r.createdAt || r.inwardDate,
          badgeColor: 'indigo',
          receipt: r
        });

        if (r.approvedAt || String(r.status || '').toUpperCase() === 'APPROVED') {
          timeline.push({
            id: `inw-approved-${r._id}`,
            type: 'INWARD_APPROVED',
            title: `Material Inward Approved & Audit Locked (${mirNumber})`,
            description: `Verified and locked by ${r.approvedBy || 'Store Manager'}`,
            user: r.approvedBy || 'Store Manager',
            timestamp: r.approvedAt || r.createdAt,
            badgeColor: 'emerald',
            receipt: r
          });
        }

        if (String(r.status || '').toUpperCase() === 'CANCELLED') {
          timeline.push({
            id: `inw-cancelled-${r._id}`,
            type: 'INWARD_CANCELLED',
            title: `Material Inward Cancelled (${mirNumber})`,
            description: `Cancelled by ${r.cancelledBy || 'Manager'}. Reason: ${r.cancelReason || 'Not specified'}`,
            user: r.cancelledBy || 'Manager',
            timestamp: r.cancelledAt || r.updatedAt,
            badgeColor: 'rose',
            receipt: r
          });
        }
      });

      timeline.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

      return new Response(JSON.stringify({
        success: true,
        data: {
          gatePass: targetPass ? { ...targetPass, _id: targetPassId, gatePassNumber: passNumber } : null,
          receiptsCount: matchingReceipts.length,
          timeline
        }
      }), { headers: corsHeaders });
    }

    // GET /api/material-inward/manage/receipts (Flat View)
    if (pathname.includes('/material-inward/manage/receipts')) {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};

      const passesMap = {};
      Object.entries(passesObj).forEach(([id, p]) => {
        const num = String(p.gatePassNumber || p.passNumber || p.passNo || id).toLowerCase().trim();
        passesMap[num] = { _id: id, id, ...p };
        passesMap[id.toLowerCase().trim()] = { _id: id, id, ...p };
      });

      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const receiptStatus = (url.searchParams.get('receiptStatus') || 'ALL').toUpperCase();
      const vendorFilter = (url.searchParams.get('vendor') || 'ALL').toLowerCase().trim();
      const startDate = url.searchParams.get('startDate') || '';
      const endDate = url.searchParams.get('endDate') || '';
      const sortBy = url.searchParams.get('sortBy') || 'date_desc';
      const page = parseInt(url.searchParams.get('page') || '1', 10);
      const limitParam = url.searchParams.get('limit') || '10';
      const limit = limitParam === 'all' ? 10000 : parseInt(limitParam, 10);

      let receiptsList = Object.entries(inwardsObj).map(([id, r]) => {
        const gpKey = String(r.gatePassNumber || r.gatePassNo || r.gatePassId || '').toLowerCase().trim();
        const parentGp = passesMap[gpKey] || null;
        const totalQty = Array.isArray(r.items) ? r.items.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0) : 0;
        const itemsCount = Array.isArray(r.items) ? r.items.length : 0;

        return {
          _id: id,
          id,
          ...r,
          totalQuantity: totalQty,
          itemsCount,
          parentGatePass: parentGp ? {
            _id: parentGp._id,
            gatePassNumber: parentGp.gatePassNumber || parentGp.passNumber || parentGp.passNo,
            date: parentGp.date || parentGp.createdAt,
            partyName: parentGp.partyName || parentGp.companyName || parentGp.vendorName,
            department: parentGp.department || '',
            vehicleNumber: parentGp.vehicleNumber || '',
            expectedReturnDate: parentGp.expectedReturnDate || parentGp.dueDate || '',
            gatePassStatus: parentGp.gatePassStatus || 'OPEN',
            returnStatus: parentGp.returnStatus || 'PENDING'
          } : null
        };
      });

      // Filters
      if (receiptStatus !== 'ALL') {
        receiptsList = receiptsList.filter(r => String(r.status || '').toUpperCase() === receiptStatus);
      }
      if (vendorFilter !== 'all') {
        receiptsList = receiptsList.filter(r => {
          const v = String(r.vendorName || r.partyName || r.parentGatePass?.partyName || '').toLowerCase();
          return v.includes(vendorFilter);
        });
      }
      if (startDate) {
        receiptsList = receiptsList.filter(r => {
          const d = (r.inwardDate || r.createdAt || '').split('T')[0];
          return d >= startDate;
        });
      }
      if (endDate) {
        receiptsList = receiptsList.filter(r => {
          const d = (r.inwardDate || r.createdAt || '').split('T')[0];
          return d <= endDate;
        });
      }
      if (search) {
        receiptsList = receiptsList.filter(r => {
          const mirNum = String(r.inwardNumber || r.inwardNo || '').toLowerCase();
          const gpNum = String(r.gatePassNumber || r.gatePassNo || '').toLowerCase();
          const gateEntry = String(r.gateEntryNumber || '').toLowerCase();
          const challan = String(r.challanInvoiceNumber || '').toLowerCase();
          const party = String(r.vendorName || r.partyName || '').toLowerCase();
          const user = String(r.createdBy || '').toLowerCase();
          const remarks = String(r.remarks || '').toLowerCase();
          const hasItemMatch = Array.isArray(r.items) && r.items.some(it => String(it.description || '').toLowerCase().includes(search));
          return mirNum.includes(search) || gpNum.includes(search) || gateEntry.includes(search) || challan.includes(search) || party.includes(search) || user.includes(search) || remarks.includes(search) || hasItemMatch;
        });
      }

      // Sorting
      receiptsList.sort((a, b) => {
        if (sortBy === 'date_asc') return new Date(a.inwardDate || a.createdAt || 0) - new Date(b.inwardDate || b.createdAt || 0);
        if (sortBy === 'qty_desc') return (b.totalQuantity || 0) - (a.totalQuantity || 0);
        if (sortBy === 'amount_desc') return (b.grandTotal || 0) - (a.grandTotal || 0);
        return new Date(b.inwardDate || b.createdAt || 0) - new Date(a.inwardDate || a.createdAt || 0);
      });

      const totalItems = receiptsList.length;
      const startIndex = (page - 1) * limit;
      const paginated = receiptsList.slice(startIndex, startIndex + limit);

      return new Response(JSON.stringify({
        success: true,
        data: {
          receipts: paginated,
          pagination: {
            currentPage: page,
            totalPages: Math.ceil(totalItems / limit) || 1,
            totalItems,
            limit
          }
        }
      }), { headers: corsHeaders });
    }

    // GET /api/material-inward/manage (Gate Pass-Wise Grouped Register with KPIs)
    if (pathname.includes('/material-inward/manage')) {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};

      const allInwardList = Object.entries(inwardsObj).map(([id, m]) => ({ _id: id, id, ...m }));

      // Map & populate all Returnable gate passes
      const rawGroups = Object.entries(passesObj)
        .map(([id, p]) => {
          const gpNum = p.gatePassNumber || p.passNumber || p.passNo || id;
          const passType = String(p.passType || p.type || p.gatePassType || 'Returnable');
          const isReturnable = passType.toLowerCase() === 'returnable';

          // Extract returnable items
          const rawItems = Array.isArray(p.items) ? p.items : [];
          const returnableItems = rawItems.filter(it => it.returnable !== false || isReturnable);
          const totalReturnableQty = returnableItems.reduce((acc, it) => acc + (Number(it.originalQuantity ?? it.quantity ?? 0)), 0);

          // Find associated inward receipts
          const cleanGpNum = String(gpNum).toLowerCase().trim();
          const cleanGpId = String(id).toLowerCase().trim();
          const matchingReceipts = allInwardList.filter(inw => {
            const mGp = String(inw.gatePassNumber || inw.gatePassNo || '').toLowerCase().trim();
            const mGpId = String(inw.gatePassId || '').toLowerCase().trim();
            return mGp === cleanGpNum || (mGpId && mGpId === cleanGpId);
          });

          // Non-cancelled receipts for return calculation
          const validReceipts = matchingReceipts.filter(r => String(r.status || '').toUpperCase() !== 'CANCELLED');

          // Item return summary with stable ID allocations
          const itemSummaries = returnableItems.map((it, idx) => {
            const itemId = it._id || it.id || `item_${idx + 1}`;
            const origQty = Number(it.originalQuantity ?? it.quantity ?? 0);
            const itDesc = String(it.description || '').trim().toLowerCase();
            const itSn = it.serialNumber;

            let receivedQty = 0;
            const allocations = [];

            validReceipts.forEach(r => {
              if (Array.isArray(r.items)) {
                r.items.forEach(rIt => {
                  const rOrigId = rIt.originalItemId || rIt.gatePassItemId || rIt._id || rIt.id;
                  const rDesc = String(rIt.description || '').trim().toLowerCase();
                  const rSn = rIt.serialNumber;

                  let isMatch = false;
                  if (itemId && rOrigId && String(itemId) === String(rOrigId)) {
                    isMatch = true;
                  } else if (itDesc && rDesc && itDesc === rDesc) {
                    isMatch = true;
                  } else if (itSn !== undefined && itSn !== null && rSn !== undefined && rSn !== null && Number(itSn) === Number(rSn)) {
                    isMatch = true;
                  }

                  if (isMatch) {
                    const recThis = Number(rIt.receivedQuantity ?? rIt.receiveQty ?? 0);
                    receivedQty += recThis;
                    allocations.push({
                      receiptId: r._id || r.id,
                      inwardNumber: r.inwardNumber || r.inwardNo,
                      inwardDate: r.inwardDate || r.createdAt,
                      challanInvoiceNumber: r.challanInvoiceNumber || '',
                      gateEntryNumber: r.gateEntryNumber || '',
                      receivedQuantity: recThis,
                      rate: Number(rIt.rate || 0),
                      taxableAmount: Number(rIt.taxableAmount || 0),
                      gstAmount: Number(rIt.gstAmount || 0),
                      totalAmount: Number(rIt.totalAmount || 0),
                      status: r.status || 'Approved'
                    });
                  }
                });
              }
            });

            const pendingQty = Math.max(0, origQty - receivedQty);
            let itemReturnStatus = 'PENDING';
            if (receivedQty >= origQty && origQty > 0) {
              itemReturnStatus = 'FULLY_RETURNED';
            } else if (receivedQty > 0) {
              itemReturnStatus = 'PARTIALLY_RETURNED';
            }

            return {
              _id: itemId,
              gatePassItemId: itemId,
              serialNumber: it.serialNumber || (idx + 1),
              description: it.description || '',
              category: it.category || '',
              unit: it.uom || it.unit || 'Nos',
              originalQuantity: origQty,
              receivedQuantity: receivedQty,
              pendingQuantity: pendingQty,
              returnStatus: itemReturnStatus,
              allocations
            };
          });

          const totalReceivedQty = itemSummaries.reduce((acc, it) => acc + it.receivedQuantity, 0);
          const totalPendingQty = Math.max(0, totalReturnableQty - totalReceivedQty);
          const returnPercentage = totalReturnableQty > 0 ? Math.min(100, Math.round((totalReceivedQty / totalReturnableQty) * 100)) : 0;

          // Status evaluation
          let computedReturnStatus = 'NO_INWARD';
          if (String(p.gatePassStatus || '').toUpperCase() === 'CANCELLED' || String(p.status || '').toLowerCase() === 'cancelled') {
            computedReturnStatus = 'CANCELLED';
          } else if (p.gatePassStatus === 'CLOSED' || (totalReceivedQty >= totalReturnableQty && totalReturnableQty > 0)) {
            computedReturnStatus = 'FULLY_RETURNED';
          } else if (totalReceivedQty > 0) {
            computedReturnStatus = 'PARTIALLY_RETURNED';
          } else if (matchingReceipts.length > 0) {
            computedReturnStatus = 'PENDING';
          } else {
            computedReturnStatus = 'NO_INWARD';
          }

          // Overdue calculation
          const expDate = p.expectedReturnDate || p.dueDate || p.validUntil || '';
          let isOverdue = false;
          let daysOverdue = 0;
          if (expDate && totalPendingQty > 0 && computedReturnStatus !== 'CANCELLED' && computedReturnStatus !== 'FULLY_RETURNED') {
            const expTime = new Date(expDate).getTime();
            const nowTime = Date.now();
            if (!isNaN(expTime) && expTime < nowTime) {
              isOverdue = true;
              daysOverdue = Math.max(1, Math.floor((nowTime - expTime) / (1000 * 60 * 60 * 24)));
            }
          }

          // Format receipts list for this group
          const sortedReceipts = [...matchingReceipts].sort((a, b) => new Date(b.inwardDate || b.createdAt || 0) - new Date(a.inwardDate || a.createdAt || 0));

          return {
            _id: id,
            id,
            gatePassNumber: gpNum,
            date: p.date || p.createdAt,
            createdAt: p.createdAt || p.date,
            partyName: p.partyName || p.companyName || p.vendorName || 'Unknown Vendor',
            vendorName: p.partyName || p.companyName || p.vendorName || 'Unknown Vendor',
            passType,
            isReturnable,
            purpose: p.purpose || '',
            department: p.department || '',
            vehicleNumber: p.vehicleNumber || p.vehicleNo || '',
            driverName: p.driverName || '',
            employeeName: p.employeeName || p.createdBy || p.requestedBy || 'Staff',
            createdBy: p.createdBy || p.employeeName || 'Staff',
            expectedReturnDate: expDate,
            isOverdue,
            daysOverdue,
            approvalStatus: p.approvalStatus || 'Approved',
            gatePassStatus: p.gatePassStatus || (computedReturnStatus === 'FULLY_RETURNED' ? 'CLOSED' : 'OPEN'),
            returnStatus: computedReturnStatus,
            receiptCount: matchingReceipts.length,
            totalReturnableQty,
            totalReceivedQty,
            totalPendingQty,
            returnPercentage,
            items: itemSummaries,
            receipts: sortedReceipts.map(r => ({
              _id: r._id || r.id,
              id: r._id || r.id,
              inwardNumber: r.inwardNumber || r.inwardNo,
              gateEntryNumber: r.gateEntryNumber || '',
              inwardDate: r.inwardDate || r.createdAt,
              challanInvoiceNumber: r.challanInvoiceNumber || '',
              documentType: r.documentType || 'Challan',
              partyName: r.partyName || r.vendorName || '',
              status: r.status || 'Approved',
              isApproved: String(r.status || '').toUpperCase() === 'APPROVED',
              taxType: r.taxType || 'CGST_SGST',
              subtotal: Number(r.subtotal) || 0,
              taxAmount: Number(r.taxAmount || r.totalTaxAmount) || 0,
              grandTotal: Number(r.grandTotal) || 0,
              totalQuantity: Array.isArray(r.items) ? r.items.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0) : 0,
              itemsCount: Array.isArray(r.items) ? r.items.length : 0,
              items: r.items || [],
              createdBy: r.createdBy || r.receivedBy || 'Store Executive',
              createdAt: r.createdAt || r.inwardDate,
              remarks: r.remarks || '',
              approvedAt: r.approvedAt,
              approvedBy: r.approvedBy,
              cancelledAt: r.cancelledAt,
              cancelledBy: r.cancelledBy,
              cancelReason: r.cancelReason
            }))
          };
        })
        .filter(g => g.isReturnable); // Focus on returnable gate passes

      // Calculate Global KPIs across all groups before filtering
      const kpis = {
        totalGatePasses: rawGroups.length,
        totalReceipts: rawGroups.reduce((acc, g) => acc + g.receiptCount, 0),
        noInwardGatePasses: rawGroups.filter(g => g.receiptCount === 0).length,
        pendingReturnGatePasses: rawGroups.filter(g => g.returnStatus === 'PENDING' || (g.returnStatus === 'NO_INWARD' && g.totalPendingQty > 0)).length,
        partiallyReturnedGatePasses: rawGroups.filter(g => g.returnStatus === 'PARTIALLY_RETURNED').length,
        fullyReturnedGatePasses: rawGroups.filter(g => g.returnStatus === 'FULLY_RETURNED' || g.gatePassStatus === 'CLOSED').length,
        totalReceivedQuantity: rawGroups.reduce((acc, g) => acc + g.totalReceivedQty, 0),
        totalPendingQuantity: rawGroups.reduce((acc, g) => acc + g.totalPendingQty, 0),
        overdueCount: rawGroups.filter(g => g.isOverdue).length
      };

      // Filters
      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const returnStatus = (url.searchParams.get('returnStatus') || 'ALL').toUpperCase();
      const gatePassStatus = (url.searchParams.get('gatePassStatus') || 'ALL').toUpperCase();
      const receiptStatus = (url.searchParams.get('receiptStatus') || 'ALL').toUpperCase();
      const hasReceipts = url.searchParams.get('hasReceipts') || 'ALL';
      const isOverdueFilter = url.searchParams.get('isOverdue') || 'ALL';
      const vendor = (url.searchParams.get('vendor') || 'ALL').toLowerCase().trim();
      const startDate = url.searchParams.get('startDate') || '';
      const endDate = url.searchParams.get('endDate') || '';
      const sortBy = url.searchParams.get('sortBy') || 'latest';
      const page = parseInt(url.searchParams.get('page') || '1', 10);
      const limitParam = url.searchParams.get('limit') || '10';
      const limit = limitParam === 'all' ? 10000 : parseInt(limitParam, 10);

      let filtered = rawGroups;

      if (returnStatus !== 'ALL') {
        filtered = filtered.filter(g => g.returnStatus === returnStatus);
      }
      if (gatePassStatus !== 'ALL') {
        filtered = filtered.filter(g => String(g.gatePassStatus).toUpperCase() === gatePassStatus);
      }
      if (hasReceipts === 'yes' || hasReceipts === 'true') {
        filtered = filtered.filter(g => g.receiptCount > 0);
      } else if (hasReceipts === 'no' || hasReceipts === 'false') {
        filtered = filtered.filter(g => g.receiptCount === 0);
      }
      if (isOverdueFilter === 'yes' || isOverdueFilter === 'true') {
        filtered = filtered.filter(g => g.isOverdue);
      } else if (isOverdueFilter === 'no' || isOverdueFilter === 'false') {
        filtered = filtered.filter(g => !g.isOverdue);
      }
      if (vendor !== 'all') {
        filtered = filtered.filter(g => g.partyName.toLowerCase().includes(vendor));
      }
      if (receiptStatus !== 'ALL') {
        filtered = filtered.filter(g => g.receipts.some(r => String(r.status || '').toUpperCase() === receiptStatus));
      }
      if (startDate) {
        filtered = filtered.filter(g => (g.date || g.createdAt || '').split('T')[0] >= startDate);
      }
      if (endDate) {
        filtered = filtered.filter(g => (g.date || g.createdAt || '').split('T')[0] <= endDate);
      }

      // Search (surfaces parent Gate Pass if child MIR or item matches, and tags matching child)
      if (search) {
        filtered = filtered.filter(g => {
          const gpNum = String(g.gatePassNumber).toLowerCase();
          const party = String(g.partyName).toLowerCase();
          const dept = String(g.department).toLowerCase();
          const veh = String(g.vehicleNumber).toLowerCase();
          const emp = String(g.employeeName).toLowerCase();

          const hasItemMatch = g.items.some(it => String(it.description || '').toLowerCase().includes(search));
          const hasReceiptMatch = g.receipts.some(r => {
            const mirNo = String(r.inwardNumber).toLowerCase();
            const gateEnt = String(r.gateEntryNumber).toLowerCase();
            const challan = String(r.challanInvoiceNumber).toLowerCase();
            const rem = String(r.remarks).toLowerCase();
            const recItemMatch = Array.isArray(r.items) && r.items.some(it => String(it.description || '').toLowerCase().includes(search));
            const matches = mirNo.includes(search) || gateEnt.includes(search) || challan.includes(search) || rem.includes(search) || recItemMatch;
            if (matches) r.isSearchMatch = true;
            return matches;
          });

          const gpMatches = gpNum.includes(search) || party.includes(search) || dept.includes(search) || veh.includes(search) || emp.includes(search) || hasItemMatch;
          if (hasReceiptMatch) g.hasChildMatch = true;

          return gpMatches || hasReceiptMatch;
        });
      }

      // Sorting
      filtered.sort((a, b) => {
        if (sortBy === 'oldest') return new Date(a.date || a.createdAt || 0) - new Date(b.date || b.createdAt || 0);
        if (sortBy === 'receipt_count_desc') return b.receiptCount - a.receiptCount;
        if (sortBy === 'receipt_count_asc') return a.receiptCount - b.receiptCount;
        if (sortBy === 'pending_qty_desc') return b.totalPendingQty - a.totalPendingQty;
        if (sortBy === 'received_qty_desc') return b.totalReceivedQty - a.totalReceivedQty;
        if (sortBy === 'vendor_asc') return a.partyName.localeCompare(b.partyName);
        return new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0); // latest
      });

      const totalGroups = filtered.length;
      const startIndex = (page - 1) * limit;
      const paginatedGroups = filtered.slice(startIndex, startIndex + limit);

      return new Response(JSON.stringify({
        success: true,
        data: {
          groups: paginatedGroups,
          kpis,
          pagination: {
            currentPage: page,
            totalPages: Math.ceil(totalGroups / limit) || 1,
            totalGroups,
            limit
          }
        }
      }), { headers: corsHeaders });
    }

    // PUT /api/material-inward/:id/cancel
    if (pathname.includes('/material-inward/') && pathname.endsWith('/cancel') && method === 'PUT') {
      const parts = pathname.split('/');
      const inwardId = parts[parts.length - 2];
      const inward = await getFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`) || {};
      if (!inward._id && !inward.inwardNumber) {
        return new Response(JSON.stringify({ success: false, message: 'Material Inward receipt not found.' }), { status: 404, headers: corsHeaders });
      }
      if (!body.reason || !body.reason.trim()) {
        return new Response(JSON.stringify({ success: false, message: 'Cancellation reason is required.' }), { status: 400, headers: corsHeaders });
      }
      inward.status = 'Cancelled';
      inward.cancelledAt = new Date().toISOString();
      inward.cancelledBy = body.cancelledBy || 'Store Manager';
      inward.cancelReason = body.reason.trim();
      await setFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`, inward);

      await recordAuditLog(tenantKey, {
        action: 'CANCEL',
        module: 'MATERIAL_INWARD',
        description: `Material Inward receipt ${inward.inwardNumber || inwardId} cancelled: ${inward.cancelReason}`,
        target: inward.inwardNumber || inwardId,
        user: inward.cancelledBy
      });

      return new Response(JSON.stringify({ success: true, message: 'Material Inward receipt cancelled successfully.', data: inward }), { headers: corsHeaders });
    }

    // GET /api/material-inward/gate-pass/:number/history
    if (pathname.includes('/material-inward/gate-pass/') && pathname.endsWith('/history')) {
      const parts = pathname.split('/');
      const rawNumber = decodeURIComponent(parts[parts.length - 2]).toLowerCase().trim();
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
      const history = Object.entries(inwardsObj)
        .map(([id, m]) => ({ _id: id, id, ...m }))
        .filter(m => (m.gatePassNumber && String(m.gatePassNumber).toLowerCase().trim() === rawNumber) || (m.gatePassNo && String(m.gatePassNo).toLowerCase().trim() === rawNumber));

      return new Response(JSON.stringify({ success: true, data: history, history }), { headers: corsHeaders });
    }

    // GET /api/material-inward/gate-pass/:number
    if (pathname.includes('/material-inward/gate-pass/')) {
      const parts = pathname.split('/');
      const rawNumber = decodeURIComponent(parts[parts.length - 1]).toLowerCase().trim();
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      let foundPass = null;

      for (const [id, p] of Object.entries(passesObj)) {
        const passNum = String(p.gatePassNumber || p.passNumber || p.passNo || '').toLowerCase().trim();
        if (passNum === rawNumber || id.toLowerCase().trim() === rawNumber) {
          foundPass = { _id: id, id, ...p };
          break;
        }
      }

      if (!foundPass) {
        return new Response(JSON.stringify({ success: false, message: `Gate Pass '${rawNumber}' not found in system.` }), { status: 404, headers: corsHeaders });
      }

      // Check inward receipts recorded against this gate pass to compute received and pending quantities
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
      const inwardList = Object.values(inwardsObj).filter(m => {
        const mPass = String(m.gatePassNumber || m.gatePassNo || '').toLowerCase().trim();
        return mPass === rawNumber || mPass === String(foundPass.gatePassNumber || foundPass.passNumber || '').toLowerCase().trim();
      });

      const rawItems = Array.isArray(foundPass.items) ? foundPass.items : [];
      const returnableItems = rawItems.map((item, idx) => {
        const origQty = Number(item.originalQuantity ?? item.quantity ?? 0);
        const itemDesc = (item.description || '').trim().toLowerCase();
        const itemId = item._id || item.id;
        const itemSn = item.serialNumber;

        let prevRec = 0;
        inwardList.forEach(inw => {
          if (Array.isArray(inw.items)) {
            inw.items.forEach(inwItem => {
              const inwDesc = (inwItem.description || '').trim().toLowerCase();
              const inwOrigId = inwItem.originalItemId || inwItem.gatePassItemId || inwItem._id || inwItem.id;
              const inwSn = inwItem.serialNumber;

              let isMatch = false;
              if (itemId && inwOrigId && String(itemId) === String(inwOrigId)) {
                isMatch = true;
              } else if (itemDesc && inwDesc && itemDesc === inwDesc) {
                isMatch = true;
              } else if (itemSn !== undefined && itemSn !== null && inwSn !== undefined && inwSn !== null && Number(itemSn) === Number(inwSn)) {
                isMatch = true;
              }

              if (isMatch) {
                prevRec += Number(inwItem.receiveQty || inwItem.receivedQuantity || 0);
              }
            });
          }
        });
        prevRec = Math.min(origQty, prevRec);
        const pending = Math.max(0, origQty - prevRec);
        return {
          ...item,
          _id: item._id || `item_${idx}`,
          serialNumber: item.serialNumber || (idx + 1),
          description: item.description || '',
          category: item.category || '',
          uom: item.uom || item.unit || 'Nos',
          unit: item.unit || item.uom || 'Nos',
          originalQuantity: origQty,
          previouslyReceivedQuantity: prevRec,
          pendingQuantity: pending,
          returnable: true
        };
      });

      const isAllItemsDone = returnableItems.length > 0 && returnableItems.every(it => (Number(it.pendingQuantity) || 0) <= 0);
      const isAnyItemsRec = returnableItems.some(it => (Number(it.previouslyReceivedQuantity) || 0) > 0);

      const calculatedReturnStatus = isAllItemsDone ? 'FULLY_RETURNED' : (isAnyItemsRec ? 'PARTIALLY_RETURNED' : (foundPass.returnStatus || 'PENDING'));
      const calculatedGatePassStatus = isAllItemsDone ? 'CLOSED' : (foundPass.gatePassStatus || 'OPEN');

      const populatedPass = {
        ...foundPass,
        gatePassNumber: foundPass.gatePassNumber || foundPass.passNumber || foundPass.passNo || foundPass._id,
        returnStatus: calculatedReturnStatus,
        gatePassStatus: calculatedGatePassStatus,
        items: returnableItems,
        returnableItems,
        isClosed: isAllItemsDone
      };

      return new Response(JSON.stringify({
        success: true,
        data: populatedPass,
        gatePass: populatedPass,
        returnableItems
      }), { headers: corsHeaders });
    }

    // PUT /api/material-inward/:id/approve
    if (pathname.includes('/material-inward/') && pathname.endsWith('/approve') && method === 'PUT') {
      const parts = pathname.split('/');
      const inwardId = parts[parts.length - 2];
      const inward = await getFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`) || {};
      inward.status = 'Approved';
      inward.isApproved = true;
      inward.approvedBy = body.approvedBy || 'Store Manager';
      inward.approvedByDesignation = body.approvedByDesignation || '';
      inward.approvedAt = new Date().toISOString();
      await setFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`, inward);

      await recordAuditLog(tenantKey, {
        action: 'APPROVE',
        module: 'MATERIAL_INWARD',
        description: `Material Inward receipt ${inward.inwardNumber || inwardId} approved by ${inward.approvedBy}`,
        target: inward.inwardNumber || inwardId,
        user: inward.approvedBy
      });

      await recordNotification(tenantKey, {
        title: 'Material Inward Approved',
        message: `Material Inward ${inward.inwardNumber || inwardId} for Gate Pass ${inward.gatePassNumber || 'GP'} approved.`,
        type: 'MATERIAL_INWARD_APPROVED',
        category: 'MATERIAL_INWARD',
        priority: 'MEDIUM',
        actionUrl: '/material-inward'
      });

      return new Response(JSON.stringify({ success: true, message: 'Material Inward receipt approved successfully.', data: inward }), { headers: corsHeaders });
    }

    // GET /api/material-inward/:id
    if (pathname.includes('/material-inward/') && method === 'GET' && !pathname.endsWith('/material-inward')) {
      const inwardId = pathname.split('/').pop();
      const inward = await getFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`);
      if (!inward) {
        return new Response(JSON.stringify({ success: false, message: 'Material Inward receipt not found.' }), { status: 404, headers: corsHeaders });
      }
      return new Response(JSON.stringify({ success: true, data: { _id: inwardId, id: inwardId, ...inward } }), { headers: corsHeaders });
    }

    // PUT /api/material-inward/:id
    if (pathname.includes('/material-inward/') && method === 'PUT') {
      const inwardId = pathname.split('/').pop();
      const existing = await getFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`) || {};

      const isApproved = String(existing.status || '').toUpperCase() === 'APPROVED' || Boolean(existing.approvedAt) || existing.isApproved === true;
      if (isApproved) {
        return new Response(JSON.stringify({
          success: false,
          message: 'Approved Material Inward receipts cannot be edited. Audit lock active.'
        }), { status: 403, headers: corsHeaders });
      }

      let updatedItems = existing.items || [];
      let calcSubtotal = existing.subtotal || 0;
      let calcTax = existing.taxAmount || 0;
      let calcGrand = existing.grandTotal || 0;

      if (Array.isArray(body.items)) {
        calcSubtotal = 0;
        calcTax = 0;
        calcGrand = 0;
        updatedItems = body.items.map((it, idx) => {
          const recQty = Number(it.receivedQuantity ?? it.receiveQty ?? 0);
          const rateVal = Number(it.rate ?? 0);
          const taxable = Math.round(recQty * rateVal * 100) / 100;
          const gstPct = Number(it.gstPercentage ?? 18);
          const gstAmt = Math.round((taxable * gstPct / 100) * 100) / 100;
          const total = Math.round((taxable + gstAmt) * 100) / 100;

          calcSubtotal += taxable;
          calcTax += gstAmt;
          calcGrand += total;

          return {
            ...it,
            serialNumber: it.serialNumber || (idx + 1),
            description: it.description || '',
            originalQuantity: Number(it.originalQuantity || 0),
            receivedQuantity: recQty,
            unit: it.unit || it.uom || 'Nos',
            rate: rateVal,
            gstPercentage: gstPct,
            taxableAmount: taxable,
            gstAmount: gstAmt,
            totalAmount: total
          };
        });

        calcSubtotal = Math.round(calcSubtotal * 100) / 100;
        calcTax = Math.round(calcTax * 100) / 100;
        calcGrand = Math.round(calcGrand * 100) / 100;
      }

      const updated = {
        ...existing,
        ...body,
        items: updatedItems,
        subtotal: Number(body.subtotal) || calcSubtotal,
        taxAmount: Number(body.taxAmount || body.totalTaxAmount) || calcTax,
        grandTotal: Number(body.grandTotal) || calcGrand,
        updatedAt: new Date().toISOString()
      };
      await setFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`, updated);
      return new Response(JSON.stringify({ success: true, message: 'Material Inward receipt updated successfully.', data: updated }), { headers: corsHeaders });
    }

    // POST /api/material-inward
    if (pathname.includes('/material-inward') && method === 'POST') {
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
      const count = Object.keys(inwardsObj).length;
      const inwardId = 'inw_' + Date.now();
      const inwardNumber = body.inwardNumber || body.inwardNo || `INW-${String(count + 1001).padStart(5, '0')}`;
      const gpNumber = body.gatePassNumber || body.gatePassNo || '';

      const rawInwItems = Array.isArray(body.items) ? body.items : [];
      let calcSubtotal = 0;
      let calcTax = 0;
      let calcGrand = 0;

      const processedItems = rawInwItems.map((it, idx) => {
        const recQty = Number(it.receivedQuantity ?? it.receiveQty ?? 0);
        const rateVal = Number(it.rate ?? 0);
        const taxable = Math.round(recQty * rateVal * 100) / 100;
        const gstPct = Number(it.gstPercentage ?? 18);
        const gstAmt = Math.round((taxable * gstPct / 100) * 100) / 100;
        const total = Math.round((taxable + gstAmt) * 100) / 100;

        calcSubtotal += taxable;
        calcTax += gstAmt;
        calcGrand += total;

        return {
          ...it,
          serialNumber: it.serialNumber || (idx + 1),
          description: it.description || '',
          originalQuantity: Number(it.originalQuantity || 0),
          receivedQuantity: recQty,
          unit: it.unit || it.uom || 'Nos',
          rate: rateVal,
          gstPercentage: gstPct,
          taxableAmount: taxable,
          gstAmount: gstAmt,
          totalAmount: total
        };
      });

      calcSubtotal = Math.round(calcSubtotal * 100) / 100;
      calcTax = Math.round(calcTax * 100) / 100;
      calcGrand = Math.round(calcGrand * 100) / 100;

      const newInward = {
        _id: inwardId,
        id: inwardId,
        inwardNumber,
        inwardNo: inwardNumber,
        gatePassNumber: gpNumber,
        gatePassNo: gpNumber,
        vendorName: body.vendorName || body.partyName || '',
        partyName: body.vendorName || body.partyName || '',
        taxType: body.taxType || 'CGST_SGST',
        items: processedItems,
        subtotal: Number(body.subtotal) || calcSubtotal,
        taxAmount: Number(body.taxAmount || body.totalTaxAmount) || calcTax,
        grandTotal: Number(body.grandTotal) || calcGrand,
        receivedBy: body.receivedBy || 'Store Executive',
        gateEntryNumber: body.gateEntryNumber || '',
        challanInvoiceNumber: body.challanInvoiceNumber || '',
        inwardDate: body.inwardDate || new Date().toISOString(),
        documentType: body.documentType || 'Challan',
        status: body.status || 'APPROVED',
        remarks: body.remarks || '',
        companyCode: tenantKey,
        createdAt: new Date().toISOString()
      };

      await setFirebaseData(`companies/${tenantKey}/material_inward/${inwardId}`, newInward);

      // Auto check if gate pass is fully returned
      if (gpNumber) {
        const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
        const passNum = String(gpNumber).toLowerCase().trim();
        for (const [id, p] of Object.entries(passesObj)) {
          const candidate = String(p.gatePassNumber || p.passNumber || p.passNo || id).toLowerCase().trim();
          if (candidate === passNum) {
            const allInwardsForPass = Object.values(inwardsObj);
            allInwardsForPass.push(newInward);

            const pItems = Array.isArray(p.items) ? p.items : [];
            let allCompleted = pItems.length > 0;
            let anyReceived = false;

            pItems.forEach(item => {
              const origQty = Number(item.originalQuantity ?? item.quantity ?? 0);
              const itemDesc = (item.description || '').trim().toLowerCase();
              const itemId = item._id || item.id;
              const itemSn = item.serialNumber;
              let totalRec = 0;

              allInwardsForPass.forEach(inw => {
                if (Array.isArray(inw.items)) {
                  inw.items.forEach(inwItem => {
                    const inwDesc = (inwItem.description || '').trim().toLowerCase();
                    const inwOrigId = inwItem.originalItemId || inwItem.gatePassItemId || inwItem._id || inwItem.id;
                    const inwSn = inwItem.serialNumber;

                    let isMatch = false;
                    if (itemId && inwOrigId && String(itemId) === String(inwOrigId)) {
                      isMatch = true;
                    } else if (itemDesc && inwDesc && itemDesc === inwDesc) {
                      isMatch = true;
                    } else if (itemSn !== undefined && itemSn !== null && inwSn !== undefined && inwSn !== null && Number(itemSn) === Number(inwSn)) {
                      isMatch = true;
                    }

                    if (isMatch) {
                      totalRec += Number(inwItem.receiveQty || inwItem.receivedQuantity || 0);
                    }
                  });
                }
              });

              if (totalRec > 0) anyReceived = true;
              if (totalRec < origQty) allCompleted = false;
            });

            if (allCompleted) {
              p.returnStatus = 'FULLY_RETURNED';
              p.gatePassStatus = 'CLOSED';
            } else if (anyReceived) {
              p.returnStatus = 'PARTIALLY_RETURNED';
              p.gatePassStatus = 'OPEN';
            }
            await setFirebaseData(`companies/${tenantKey}/gate_passes/${id}`, p);
            break;
          }
        }
      }

      await recordAuditLog(tenantKey, {
        action: 'CREATE',
        module: 'MATERIAL_INWARD',
        description: `Material Inward receipt ${inwardNumber} recorded against Gate Pass ${gpNumber}`,
        target: inwardNumber,
        user: newInward.receivedBy
      });

      await recordNotification(tenantKey, {
        title: 'Material Inward Processed',
        message: `Material Inward ${inwardNumber} recorded for Gate Pass ${gpNumber}.`,
        type: 'MATERIAL_INWARD_CREATED',
        category: 'MATERIAL_INWARD',
        priority: 'MEDIUM',
        actionUrl: '/material-inward'
      });

      return new Response(JSON.stringify({ success: true, message: 'Material Inward receipt created successfully.', data: newInward }), { headers: corsHeaders });
    }

    // GET /api/material-inward
    if (pathname.includes('/material-inward')) {
      const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
      const inwardsList = Object.entries(inwardsObj).map(([id, m]) => ({ _id: id, id, ...m }));
      return new Response(JSON.stringify({ success: true, data: inwardsList, receipts: inwardsList }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 16. NOTIFICATIONS ENDPOINTS (/api/notifications & /api/superadmin/notifications)
    // ---------------------------------------------------------

    // PATCH /api/notifications/:id/read or /api/superadmin/notifications/:id/read
    if (pathname.includes('/notifications/') && pathname.endsWith('/read') && method === 'PATCH') {
      const parts = pathname.split('/');
      const notifId = parts[parts.length - 2];
      const existing = await getFirebaseData(`companies/${tenantKey}/notifications/${notifId}`) || {};
      existing.isRead = true;
      existing.read = true;
      existing.readAt = new Date().toISOString();
      await setFirebaseData(`companies/${tenantKey}/notifications/${notifId}`, existing);
      return new Response(JSON.stringify({ success: true, message: 'Notification marked as read', data: existing }), { headers: corsHeaders });
    }

    // PATCH /api/notifications/read-all or /api/superadmin/notifications/read-all
    if (pathname.includes('/notifications/read-all') && method === 'PATCH') {
      const notifsObj = await getFirebaseData(`companies/${tenantKey}/notifications`) || {};
      for (const [id, n] of Object.entries(notifsObj)) {
        if (!n.isRead) {
          n.isRead = true;
          n.read = true;
          await setFirebaseData(`companies/${tenantKey}/notifications/${id}`, n);
        }
      }
      return new Response(JSON.stringify({ success: true, message: 'All notifications marked as read' }), { headers: corsHeaders });
    }

    // DELETE /api/notifications/:id or /api/superadmin/notifications/:id
    if (pathname.includes('/notifications/') && method === 'DELETE') {
      const notifId = pathname.split('/').pop();
      await deleteFirebaseData(`companies/${tenantKey}/notifications/${notifId}`);
      return new Response(JSON.stringify({ success: true, message: 'Notification deleted' }), { headers: corsHeaders });
    }

    // GET /api/notifications or /api/superadmin/notifications
    if (pathname.includes('/notifications')) {
      let notifsObj = await getFirebaseData(`companies/${tenantKey}/notifications`) || {};
      let notifsList = Object.entries(notifsObj).map(([id, n]) => ({ _id: id, id, ...n }));

      // If no notifications yet, synthesize rich real operational notifications from existing records
      if (notifsList.length === 0) {
        const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
        const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
        
        for (const [id, p] of Object.entries(passesObj)) {
          const passNum = p.gatePassNumber || p.passNumber || p.passNo || id;
          const party = p.companyName || p.partyName || p.vendorName || 'Vendor';
          const isApp = p.status === 'APPROVED' || p.approvalStatus === 'Approved';
          const notifId = 'notif_init_' + id;
          const notif = {
            _id: notifId,
            id: notifId,
            title: isApp ? 'Gate Pass Approved' : 'Gate Pass Created',
            message: isApp 
              ? `Gate Pass ${passNum} for ${party} has been approved and is active for Material Inward.`
              : `Gate Pass ${passNum} for ${party} was created awaiting review.`,
            type: isApp ? 'GATE_PASS_APPROVED' : 'GATE_PASS_CREATED',
            category: 'GATE_PASS',
            priority: isApp ? 'HIGH' : 'MEDIUM',
            isRead: false,
            read: false,
            actionUrl: isApp ? '/material-inward' : '/gate-pass/manage',
            createdAt: p.createdAt || new Date().toISOString()
          };
          await setFirebaseData(`companies/${tenantKey}/notifications/${notifId}`, notif);
          notifsList.push(notif);
        }

        for (const [id, inw] of Object.entries(inwardsObj)) {
          const inwNum = inw.inwardNumber || inw.inwardNo || id;
          const notifId = 'notif_inw_' + id;
          const notif = {
            _id: notifId,
            id: notifId,
            title: 'Material Inward Recorded',
            message: `Material Inward ${inwNum} received for Gate Pass ${inw.gatePassNumber || 'GP'}.`,
            type: 'MATERIAL_INWARD_CREATED',
            category: 'MATERIAL_INWARD',
            priority: 'MEDIUM',
            isRead: false,
            read: false,
            actionUrl: '/material-inward',
            createdAt: inw.createdAt || new Date().toISOString()
          };
          await setFirebaseData(`companies/${tenantKey}/notifications/${notifId}`, notif);
          notifsList.push(notif);
        }
      }

      notifsList.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      const isReadFilter = url.searchParams.get('isRead');
      const catFilter = url.searchParams.get('category');
      const prioFilter = url.searchParams.get('priority');
      const search = (url.searchParams.get('search') || '').toLowerCase().trim();

      let filtered = notifsList;
      if (isReadFilter !== null && isReadFilter !== undefined && isReadFilter !== '') {
        const boolVal = isReadFilter === 'true';
        filtered = filtered.filter(n => Boolean(n.isRead || n.read) === boolVal);
      }
      if (catFilter) {
        filtered = filtered.filter(n => String(n.category || '').toLowerCase() === catFilter.toLowerCase());
      }
      if (prioFilter) {
        filtered = filtered.filter(n => String(n.priority || '').toLowerCase() === prioFilter.toLowerCase());
      }
      if (search) {
        filtered = filtered.filter(n => 
          (n.title && n.title.toLowerCase().includes(search)) ||
          (n.message && n.message.toLowerCase().includes(search))
        );
      }

      const page = parseInt(url.searchParams.get('page') || '1', 10);
      const limit = parseInt(url.searchParams.get('limit') || '15', 10);
      const start = (page - 1) * limit;
      const paginated = filtered.slice(start, start + limit);
      const unreadCount = notifsList.filter(n => !n.isRead && !n.read).length;

      return new Response(JSON.stringify({
        success: true,
        data: paginated,
        notifications: paginated,
        pagination: {
          total: filtered.length,
          pages: Math.ceil(filtered.length / limit) || 1,
          currentPage: page,
          limit
        },
        unreadCount
      }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 17. AUDIT LOGS & ACTIVITY ENDPOINTS (/api/audit-logs, /api/dashboard/recent-activity)
    // ---------------------------------------------------------
    if (pathname.includes('/audit-logs') || pathname.includes('/dashboard/recent-activity')) {
      let logsObj = await getFirebaseData(`companies/${tenantKey}/audit_logs`) || {};
      let logsList = Object.entries(logsObj).map(([id, l]) => ({ _id: id, id, ...l }));

      // If logs are empty, auto-populate from real records
      if (logsList.length === 0) {
        const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
        const inwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};
        
        for (const [id, p] of Object.entries(passesObj)) {
          const passNum = p.gatePassNumber || p.passNumber || p.passNo || id;
          const isApp = p.status === 'APPROVED' || p.approvalStatus === 'Approved';
          
          const createLog = {
            _id: 'log_gp_create_' + id,
            id: 'log_gp_create_' + id,
            action: 'CREATE',
            module: 'GATE_PASS',
            description: `Gate Pass ${passNum} created for ${p.companyName || p.partyName || 'Vendor'}`,
            target: passNum,
            user: p.requestedBy || p.createdBy || 'Staff Member',
            actor: p.requestedBy || p.createdBy || 'Staff Member',
            actorRole: 'Operations Staff',
            timestamp: p.createdAt || new Date().toISOString(),
            createdAt: p.createdAt || new Date().toISOString()
          };
          logsList.push(createLog);
          await setFirebaseData(`companies/${tenantKey}/audit_logs/${createLog._id}`, createLog);

          if (isApp) {
            const approveLog = {
              _id: 'log_gp_app_' + id,
              id: 'log_gp_app_' + id,
              action: 'APPROVE',
              module: 'GATE_PASS',
              description: `Gate Pass ${passNum} approved by ${p.approvedBy || 'Store Manager'}`,
              target: passNum,
              user: p.approvedBy || 'Store Manager',
              actor: p.approvedBy || 'Store Manager',
              actorRole: 'Store Manager',
              timestamp: p.approvedAt || p.createdAt || new Date().toISOString(),
              createdAt: p.approvedAt || p.createdAt || new Date().toISOString()
            };
            logsList.push(approveLog);
            await setFirebaseData(`companies/${tenantKey}/audit_logs/${approveLog._id}`, approveLog);
          }
        }

        for (const [id, inw] of Object.entries(inwardsObj)) {
          const inwNum = inw.inwardNumber || inw.inwardNo || id;
          const inwLog = {
            _id: 'log_inw_' + id,
            id: 'log_inw_' + id,
            action: 'CREATE',
            module: 'MATERIAL_INWARD',
            description: `Material Inward receipt ${inwNum} processed for Gate Pass ${inw.gatePassNumber || 'GP'}`,
            target: inwNum,
            user: inw.receivedBy || 'Store Executive',
            actor: inw.receivedBy || 'Store Executive',
            actorRole: 'Store Executive',
            timestamp: inw.createdAt || new Date().toISOString(),
            createdAt: inw.createdAt || new Date().toISOString()
          };
          logsList.push(inwLog);
          await setFirebaseData(`companies/${tenantKey}/audit_logs/${inwLog._id}`, inwLog);
        }
      }

      logsList.sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0));

      if (pathname.includes('/dashboard/recent-activity')) {
        const recents = logsList.slice(0, 10).map(l => ({
          _id: l._id,
          id: l._id,
          title: `${l.action} ${l.module ? l.module.replace('_', ' ') : 'EVENT'}`,
          description: l.description,
          timestamp: l.timestamp || l.createdAt,
          type: l.module || 'SYSTEM',
          user: l.user || l.actor || 'Staff'
        }));
        return new Response(JSON.stringify({ success: true, data: recents, activities: recents }), { headers: corsHeaders });
      }

      // Filtering for /audit-logs & /audit-logs/my-activity
      const search = (url.searchParams.get('search') || '').toLowerCase().trim();
      const moduleFilter = url.searchParams.get('module');
      const actionFilter = url.searchParams.get('action');

      let filtered = logsList;
      if (moduleFilter) {
        filtered = filtered.filter(l => String(l.module || '').toLowerCase() === moduleFilter.toLowerCase());
      }
      if (actionFilter) {
        filtered = filtered.filter(l => String(l.action || '').toLowerCase() === actionFilter.toLowerCase());
      }
      if (search) {
        filtered = filtered.filter(l => 
          (l.description && l.description.toLowerCase().includes(search)) ||
          (l.target && l.target.toLowerCase().includes(search)) ||
          (l.user && l.user.toLowerCase().includes(search)) ||
          (l.actor && l.actor.toLowerCase().includes(search))
        );
      }

      if (pathname.endsWith('/export')) {
        const csvRows = ['Timestamp,User,Role,Module,Action,Description,Target'];
        filtered.forEach(l => {
          const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
          csvRows.push([esc(l.createdAt || l.timestamp), esc(l.user || l.actor), esc(l.actorRole), esc(l.module), esc(l.action), esc(l.description), esc(l.target)].join(','));
        });
        return new Response(csvRows.join('\n'), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="Audit_Logs.csv"'
          }
        });
      }

      const page = parseInt(url.searchParams.get('page') || '1', 10);
      const limit = parseInt(url.searchParams.get('limit') || '15', 10);
      const start = (page - 1) * limit;
      const paginated = filtered.slice(start, start + limit);

      return new Response(JSON.stringify({
        success: true,
        data: paginated,
        logs: paginated,
        pagination: {
          total: filtered.length,
          pages: Math.ceil(filtered.length / limit) || 1,
          currentPage: page,
          limit
        }
      }), { headers: corsHeaders });
    }

    // ---------------------------------------------------------
    // 18. REPORTS & MIS ENDPOINTS (/api/reports/*)
    // ---------------------------------------------------------
    if (pathname.includes('/reports')) {
      const passesObj = await getFirebaseData(`companies/${tenantKey}/gate_passes`) || {};
      const rawInwardsObj = await getFirebaseData(`companies/${tenantKey}/material_inward`) || {};

      // Filter active (non-cancelled) inward receipts for return calculation
      const activeInwardList = Object.entries(rawInwardsObj).map(([id, inw]) => ({
        _id: id,
        id,
        ...inw
      })).filter(inw => {
        const st = String(inw.status || '').toUpperCase();
        return st !== 'CANCELLED';
      });

      // GET /api/reports/parties
      if (pathname.endsWith('/reports/parties')) {
        const partiesSet = new Set();
        Object.values(passesObj).forEach(p => {
          const name = p.companyName || p.partyName || p.vendorName;
          if (name) partiesSet.add(name);
        });
        Object.values(rawInwardsObj).forEach(inw => {
          const name = inw.partyName || inw.vendorName;
          if (name) partiesSet.add(name);
        });
        const parties = Array.from(partiesSet).sort();
        return new Response(JSON.stringify({ success: true, data: parties }), { headers: corsHeaders });
      }

      // Helper function to build dynamic gate passes with real inward cross-referencing
      const buildDynamicPasses = () => {
        return Object.entries(passesObj).map(([id, p]) => {
          const passNum = String(p.gatePassNumber || p.passNumber || p.passNo || id).trim();
          const passNumLower = passNum.toLowerCase();

          // Find all inward receipts for this gate pass
          const inwsForPass = activeInwardList.filter(inw => {
            const mPass = String(inw.gatePassNumber || inw.gatePassNo || '').trim().toLowerCase();
            return mPass === passNumLower || inw.gatePassId === id || inw.gatePassId === p._id;
          });

          const rawItems = Array.isArray(p.items) ? p.items : [];
          const isReturnablePass = (p.passType || p.gatePassType || 'Returnable') === 'Returnable';

          let totalQty = 0;
          let totalReturnableQty = 0;
          let totalReturnedQty = 0;
          let totalTaxable = 0;

          const dynamicItems = rawItems.map((item, idx) => {
            const origQty = Number(item.originalQuantity ?? item.quantity ?? 0);
            const isReturnable = item.returnable !== false || isReturnablePass;
            const itemDesc = (item.description || '').trim().toLowerCase();
            const itemId = item._id || item.id;
            const itemSn = item.serialNumber !== undefined && item.serialNumber !== null ? Number(item.serialNumber) : (idx + 1);

            let recQty = 0;
            const itemAllocations = [];

            if (isReturnable) {
              inwsForPass.forEach(inw => {
                const inwItems = Array.isArray(inw.items) ? inw.items : [];
                inwItems.forEach(inwIt => {
                  const inwDesc = (inwIt.description || '').trim().toLowerCase();
                  const inwOrigId = inwIt.originalItemId || inwIt.gatePassItemId || inwIt._id || inwIt.id;
                  const inwSn = inwIt.serialNumber !== undefined && inwIt.serialNumber !== null ? Number(inwIt.serialNumber) : null;

                  let isMatch = false;
                  if (itemId && inwOrigId && String(itemId) === String(inwOrigId)) {
                    isMatch = true;
                  } else if (itemDesc && inwDesc && itemDesc === inwDesc) {
                    isMatch = true;
                  } else if (itemSn !== null && inwSn !== null && itemSn === inwSn) {
                    isMatch = true;
                  }

                  if (isMatch) {
                    const q = Number(inwIt.receiveQty ?? inwIt.receivedQuantity ?? 0);
                    if (q > 0) {
                      const allocRate = Number(inwIt.rate) || itemRate || 0;
                      const allocTaxable = (inwIt.taxableAmount !== undefined && inwIt.taxableAmount !== null && Number(inwIt.taxableAmount) > 0)
                        ? Number(inwIt.taxableAmount)
                        : Math.round(q * allocRate * 100) / 100;
                      const allocGstPct = Number(inwIt.gstPercentage ?? 18);
                      const allocGst = (inwIt.gstAmount !== undefined && inwIt.gstAmount !== null && Number(inwIt.gstAmount) > 0)
                        ? Number(inwIt.gstAmount)
                        : Math.round(allocTaxable * (allocGstPct / 100) * 100) / 100;
                      const allocTotal = (inwIt.totalAmount !== undefined && inwIt.totalAmount !== null && Number(inwIt.totalAmount) > 0)
                        ? Number(inwIt.totalAmount)
                        : Math.round((allocTaxable + allocGst) * 100) / 100;

                      recQty += q;
                      itemAllocations.push({
                        receiptId: inw._id || inw.id,
                        inwardNumber: inw.inwardNumber || inw.inwardNo || 'INW',
                        inwardDate: inw.inwardDate || inw.createdAt,
                        receivedQuantity: q,
                        rate: allocRate,
                        taxableAmount: allocTaxable,
                        gstPercentage: allocGstPct,
                        gstAmount: allocGst,
                        totalAmount: allocTotal,
                        challanInvoiceNumber: inw.challanInvoiceNumber || '',
                        gateEntryNumber: inw.gateEntryNumber || ''
                      });
                    }
                  }
                });
              });
            }

            recQty = Math.min(origQty, recQty);
            const balQty = Math.max(0, origQty - recQty);

            totalQty += origQty;
            if (isReturnable) {
              totalReturnableQty += origQty;
              totalReturnedQty += recQty;
            }

            const itemRate = Number(item.rate || 0);
            const lineTaxable = origQty * itemRate;
            totalTaxable += lineTaxable;

            let itemReturnStatus = 'PENDING';
            if (!isReturnable) itemReturnStatus = 'NON_RETURNABLE';
            else if (recQty >= origQty && origQty > 0) itemReturnStatus = 'FULLY_RETURNED';
            else if (recQty > 0) itemReturnStatus = 'PARTIALLY_RETURNED';
            else itemReturnStatus = 'PENDING';

            return {
              ...item,
              _id: itemId || `it_${idx}`,
              serialNumber: itemSn,
              description: item.description || '',
              category: item.category || 'OCR',
              quantity: origQty,
              originalQuantity: origQty,
              receivedQuantity: recQty,
              returnedQuantity: recQty,
              balanceQuantity: balQty,
              balanceReturnableQuantity: balQty,
              unit: item.uom || item.unit || 'Nos',
              rate: itemRate,
              taxableAmount: Math.round(lineTaxable * 100) / 100,
              returnable: isReturnable,
              itemReturnStatus,
              allocations: itemAllocations
            };
          });

          const balReturnableQty = Math.max(0, totalReturnableQty - totalReturnedQty);
          let derivedReturnStatus = 'NO_INWARD';
          if (String(p.gatePassStatus || '').toUpperCase() === 'CANCELLED' || String(p.status || '').toLowerCase() === 'cancelled') {
            derivedReturnStatus = 'CANCELLED';
          } else if (totalReturnableQty === 0) {
            derivedReturnStatus = 'NO_INWARD';
          } else if (balReturnableQty === 0 && totalReturnableQty > 0) {
            derivedReturnStatus = 'FULLY_RETURNED';
          } else if (totalReturnedQty > 0) {
            derivedReturnStatus = 'PARTIALLY_RETURNED';
          } else {
            derivedReturnStatus = inwsForPass.length > 0 ? 'PARTIALLY_RETURNED' : 'PENDING';
          }

          const isClosed = derivedReturnStatus === 'FULLY_RETURNED' || String(p.gatePassStatus || '').toUpperCase() === 'CLOSED' || p.isClosed === true;
          const derivedGatePassStatus = derivedReturnStatus === 'CANCELLED' ? 'CANCELLED' : (isClosed ? 'CLOSED' : (p.gatePassStatus || 'OPEN'));

          const gstAmount = Math.round(totalTaxable * 0.18 * 100) / 100;
          const grandTotal = Math.round((totalTaxable + gstAmount) * 100) / 100;

          // Find final inward voucher if closed
          let finalInwardNumber = '-';
          let finalInwardDate = null;
          if (inwsForPass.length > 0) {
            const sortedInws = [...inwsForPass].sort((a, b) => new Date(b.inwardDate || b.createdAt) - new Date(a.inwardDate || a.createdAt));
            finalInwardNumber = sortedInws[0].inwardNumber || sortedInws[0].inwardNo || '-';
            finalInwardDate = sortedInws[0].inwardDate || sortedInws[0].createdAt;
          }

          return {
            _id: id,
            id,
            gatePassNumber: passNum,
            date: p.date || p.createdAt || new Date().toISOString(),
            companyName: p.companyName || p.partyName || p.vendorName || 'General',
            partyName: p.companyName || p.partyName || p.vendorName || 'General',
            vendorAddress: p.vendorAddress || '',
            vendorGstin: p.vendorGstin || '',
            department: p.department || 'GENERAL',
            vehicleNumber: p.vehicleNumber || '-',
            driverName: p.driverName || '-',
            purpose: p.purpose || '-',
            passType: p.passType || 'Returnable',
            materialType: p.passType || 'Returnable',
            status: p.status || 'APPROVED',
            gatePassStatus: derivedGatePassStatus,
            returnStatus: derivedReturnStatus,
            approvalStatus: p.approvalStatus || (derivedGatePassStatus === 'CANCELLED' ? 'Cancelled' : 'Approved'),
            approvedBy: p.approvedBy || '',
            approvedByDesignation: p.approvedByDesignation || '',
            createdBy: p.createdBy || p.requestedBy || 'Store Executive',
            createdByDesignation: p.createdByDesignation || '',
            items: dynamicItems,
            itemCount: dynamicItems.length,
            totalQuantity: totalQty,
            returnableQuantity: totalReturnableQty,
            returnedQuantity: totalReturnedQty,
            balanceReturnableQuantity: balReturnableQty,
            taxableAmount: Math.round(totalTaxable * 100) / 100,
            gstAmount,
            totalGst: gstAmount,
            grandTotal,
            receiptCount: inwsForPass.length,
            inwardReceipts: inwsForPass,
            finalInwardNumber,
            finalInwardDate,
            expectedReturnDate: p.expectedReturnDate || null,
            closureDate: isClosed ? (finalInwardDate || p.updatedAt || p.date) : null
          };
        });
      };

      // Filter and paginate helper
      const params = Object.fromEntries(url.searchParams.entries());
      const page = parseInt(params.page || '1', 10);
      const pageSize = parseInt(params.pageSize || params.limit || '25', 10);

      const filterByDates = (list, dateKey = 'date') => {
        return list.filter(item => {
          const d = new Date(item[dateKey]);
          if (isNaN(d.getTime())) return true;
          if (params.fromDate) {
            const start = new Date(params.fromDate);
            start.setHours(0, 0, 0, 0);
            if (d < start) return false;
          }
          if (params.toDate) {
            const end = new Date(params.toDate);
            end.setHours(23, 59, 59, 999);
            if (d > end) return false;
          }
          return true;
        });
      };

      const dynamicPasses = buildDynamicPasses();

      // REPORT 1: /api/reports/gate-pass
      if (pathname.endsWith('/reports/gate-pass')) {
        let list = filterByDates(dynamicPasses, 'date');

        if (params.gatePassStatus && params.gatePassStatus !== 'All') {
          list = list.filter(p => p.gatePassStatus === params.gatePassStatus);
        }
        if (params.returnStatus && params.returnStatus !== 'All') {
          list = list.filter(p => p.returnStatus === params.returnStatus);
        }
        if (params.materialType && params.materialType !== 'All') {
          const target = params.materialType === 'RETURNABLE' ? 'Returnable' : 'Non-Returnable';
          list = list.filter(p => p.passType === target);
        }
        if (params.party && params.party !== 'All') {
          list = list.filter(p => p.companyName === params.party);
        }
        if (params.gatePassNumber && params.gatePassNumber.trim()) {
          const q = params.gatePassNumber.trim().toLowerCase();
          list = list.filter(p => p.gatePassNumber.toLowerCase().includes(q));
        }

        list.sort((a, b) => new Date(b.date) - new Date(a.date));

        const kpis = {
          totalGatePasses: list.length,
          totalQuantity: list.reduce((s, p) => s + p.totalQuantity, 0),
          returnableQuantity: list.reduce((s, p) => s + p.returnableQuantity, 0),
          returnedQuantity: list.reduce((s, p) => s + p.returnedQuantity, 0),
          balanceReturnableQuantity: list.reduce((s, p) => s + p.balanceReturnableQuantity, 0),
          totalTaxableAmount: Math.round(list.reduce((s, p) => s + p.taxableAmount, 0) * 100) / 100,
          totalGst: Math.round(list.reduce((s, p) => s + p.totalGst, 0) * 100) / 100,
          grandTotal: Math.round(list.reduce((s, p) => s + p.grandTotal, 0) * 100) / 100,
          openCount: list.filter(p => p.gatePassStatus === 'OPEN').length,
          closedCount: list.filter(p => p.gatePassStatus === 'CLOSED').length,
          cancelledCount: list.filter(p => p.gatePassStatus === 'CANCELLED').length,
          pendingCount: list.filter(p => p.returnStatus === 'PENDING').length,
          partiallyReturnedCount: list.filter(p => p.returnStatus === 'PARTIALLY_RETURNED').length,
          fullyReturnedCount: list.filter(p => p.returnStatus === 'FULLY_RETURNED').length
        };

        const totalItems = list.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = list.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }

      // REPORT 2: /api/reports/material-inward
      if (pathname.endsWith('/reports/material-inward')) {
        let allInws = Object.entries(rawInwardsObj).map(([id, inw]) => {
          const rawItems = Array.isArray(inw.items) ? inw.items : [];
          let computedQty = 0;
          let computedTaxable = 0;
          let computedGst = 0;
          let computedGrand = 0;
          rawItems.forEach(it => {
            const q = Number(it.receivedQuantity ?? it.receiveQty ?? 0);
            const r = Number(it.rate ?? 0);
            const tax = (it.taxableAmount !== undefined && it.taxableAmount !== null && Number(it.taxableAmount) > 0)
              ? Number(it.taxableAmount)
              : Math.round(q * r * 100) / 100;
            const gstPct = Number(it.gstPercentage ?? 18);
            const gst = (it.gstAmount !== undefined && it.gstAmount !== null && Number(it.gstAmount) > 0)
              ? Number(it.gstAmount)
              : Math.round(tax * (gstPct / 100) * 100) / 100;
            const tot = (it.totalAmount !== undefined && it.totalAmount !== null && Number(it.totalAmount) > 0)
              ? Number(it.totalAmount)
              : Math.round((tax + gst) * 100) / 100;
            computedQty += q;
            computedTaxable += tax;
            computedGst += gst;
            computedGrand += tot;
          });

          const totalQuantity = (inw.totalQuantity !== undefined && inw.totalQuantity !== null && Number(inw.totalQuantity) > 0)
            ? Number(inw.totalQuantity)
            : (computedQty || (rawItems.length > 0 ? rawItems.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0) : 0));
          const subtotal = (inw.subtotal !== undefined && inw.subtotal !== null && Number(inw.subtotal) > 0)
            ? Number(inw.subtotal)
            : Math.round(computedTaxable * 100) / 100;
          const taxAmount = (inw.taxAmount !== undefined && inw.taxAmount !== null && Number(inw.taxAmount) > 0)
            ? Number(inw.taxAmount)
            : ((inw.totalTaxAmount !== undefined && inw.totalTaxAmount !== null && Number(inw.totalTaxAmount) > 0)
              ? Number(inw.totalTaxAmount)
              : Math.round(computedGst * 100) / 100);
          const grandTotal = (inw.grandTotal !== undefined && inw.grandTotal !== null && Number(inw.grandTotal) > 0)
            ? Number(inw.grandTotal)
            : Math.round((subtotal + taxAmount) * 100) / 100;

          return {
            _id: id,
            id,
            ...inw,
            inwardNumber: inw.inwardNumber || inw.inwardNo || id,
            inwardDate: inw.inwardDate || inw.createdAt,
            partyName: inw.partyName || inw.vendorName || '-',
            gatePassNumber: inw.gatePassNumber || inw.gatePassNo || '-',
            itemsCount: rawItems.length,
            totalQuantity,
            receivedQuantity: totalQuantity,
            subtotal,
            taxAmount,
            totalGst: taxAmount,
            gstAmount: taxAmount,
            grandTotal,
            receiptStatus: inw.status || 'APPROVED'
          };
        });

        let list = filterByDates(allInws, 'inwardDate');
        if (params.party && params.party !== 'All') {
          list = list.filter(r => r.partyName === params.party);
        }
        if (params.gatePassNumber && params.gatePassNumber.trim()) {
          const q = params.gatePassNumber.trim().toLowerCase();
          list = list.filter(r => r.gatePassNumber.toLowerCase().includes(q));
        }
        if (params.materialInwardNumber && params.materialInwardNumber.trim()) {
          const q = params.materialInwardNumber.trim().toLowerCase();
          list = list.filter(r => r.inwardNumber.toLowerCase().includes(q));
        }
        if (params.receiptStatus && params.receiptStatus !== 'All') {
          list = list.filter(r => String(r.receiptStatus).toUpperCase() === params.receiptStatus.toUpperCase());
        }

        list.sort((a, b) => new Date(b.inwardDate) - new Date(a.inwardDate));

        const kpis = {
          totalReceipts: list.length,
          totalReceivedQuantity: list.reduce((s, r) => s + r.totalQuantity, 0),
          totalTaxableAmount: Math.round(list.reduce((s, r) => s + r.subtotal, 0) * 100) / 100,
          totalGstAmount: Math.round(list.reduce((s, r) => s + r.taxAmount, 0) * 100) / 100,
          grandTotal: Math.round(list.reduce((s, r) => s + r.grandTotal, 0) * 100) / 100,
          distinctGatePasses: new Set(list.map(r => r.gatePassNumber).filter(Boolean)).size
        };

        const totalItems = list.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = list.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }

      // REPORT 3: /api/reports/returnable-material
      if (pathname.endsWith('/reports/returnable-material')) {
        let rows = [];
        dynamicPasses.forEach(p => {
          (p.items || []).filter(it => it.returnable).forEach((it, idx) => {
            const passDate = new Date(p.date);
            const now = new Date();
            const daysPending = Math.max(0, Math.floor((now - passDate) / (1000 * 60 * 60 * 24)));

            rows.push({
              _id: `${p._id}_${idx}`,
              gatePassId: p._id,
              gatePassNumber: p.gatePassNumber,
              date: p.date,
              party: p.companyName,
              companyName: p.companyName,
              partyName: p.companyName,
              itemName: it.description || '',
              itemDescription: it.description || '',
              category: it.category,
              originalQuantity: it.originalQuantity,
              returnableQuantity: it.originalQuantity,
              returnedQuantity: it.returnedQuantity,
              pendingQuantity: it.balanceQuantity,
              balanceQuantity: it.balanceQuantity,
              unit: it.unit,
              rate: it.rate,
              taxableAmount: it.taxableAmount,
              returnStatus: it.itemReturnStatus,
              daysPending,
              expectedReturnDate: p.expectedReturnDate || null,
              gatePassStatus: p.gatePassStatus
            });
          });
        });

        rows = filterByDates(rows, 'date');
        if (params.party && params.party !== 'All') {
          rows = rows.filter(r => r.companyName === params.party);
        }
        if (params.returnStatus && params.returnStatus !== 'All') {
          rows = rows.filter(r => r.returnStatus === params.returnStatus);
        }
        if (params.gatePassNumber && params.gatePassNumber.trim()) {
          const q = params.gatePassNumber.trim().toLowerCase();
          rows = rows.filter(r => r.gatePassNumber.toLowerCase().includes(q));
        }
        if (params.item && params.item.trim()) {
          const q = params.item.trim().toLowerCase();
          rows = rows.filter(r => (r.itemDescription || r.itemName || '').toLowerCase().includes(q));
        }

        rows.sort((a, b) => new Date(b.date) - new Date(a.date));

        const kpis = {
          totalReturnableItems: rows.length,
          totalReturnableQuantity: rows.reduce((s, r) => s + r.originalQuantity, 0),
          totalReturnedQuantity: rows.reduce((s, r) => s + r.returnedQuantity, 0),
          totalPendingQuantity: rows.reduce((s, r) => s + r.balanceQuantity, 0),
          fullyReturnedCount: rows.filter(r => r.returnStatus === 'FULLY_RETURNED').length,
          partiallyReturnedCount: rows.filter(r => r.returnStatus === 'PARTIALLY_RETURNED').length,
          pendingCount: rows.filter(r => r.returnStatus === 'PENDING').length
        };

        const totalItems = rows.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = rows.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }

      // REPORT 4: /api/reports/pending-returns
      if (pathname.endsWith('/reports/pending-returns')) {
        let rows = [];
        dynamicPasses.forEach(p => {
          (p.items || []).filter(it => it.returnable && it.balanceQuantity > 0).forEach((it, idx) => {
            const passDate = new Date(p.date);
            const now = new Date();
            const daysPending = Math.max(0, Math.floor((now - passDate) / (1000 * 60 * 60 * 24)));

            rows.push({
              _id: `${p._id}_${idx}`,
              gatePassId: p._id,
              gatePassNumber: p.gatePassNumber,
              date: p.date,
              party: p.companyName,
              companyName: p.companyName,
              partyName: p.companyName,
              itemName: it.description || '',
              itemDescription: it.description || '',
              category: it.category,
              originalQuantity: it.originalQuantity,
              returnableQuantity: it.originalQuantity,
              returnedQuantity: it.returnedQuantity,
              pendingQuantity: it.balanceQuantity,
              balanceQuantity: it.balanceQuantity,
              unit: it.unit,
              daysPending,
              expectedReturnDate: p.expectedReturnDate || null,
              gatePassStatus: p.gatePassStatus
            });
          });
        });

        rows = filterByDates(rows, 'date');
        if (params.party && params.party !== 'All') {
          rows = rows.filter(r => r.companyName === params.party);
        }
        if (params.gatePassNumber && params.gatePassNumber.trim()) {
          const q = params.gatePassNumber.trim().toLowerCase();
          rows = rows.filter(r => r.gatePassNumber.toLowerCase().includes(q));
        }
        if (params.item && params.item.trim()) {
          const q = params.item.trim().toLowerCase();
          rows = rows.filter(r => (r.itemDescription || r.itemName || '').toLowerCase().includes(q));
        }

        rows.sort((a, b) => b.daysPending - a.daysPending);

        const kpis = {
          totalPendingItems: rows.length,
          totalPendingQuantity: rows.reduce((s, r) => s + r.pendingQuantity, 0),
          overdueCount: rows.filter(r => r.daysPending > 30).length,
          criticalCount: rows.filter(r => r.daysPending > 60).length
        };

        const totalItems = rows.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = rows.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }

      // REPORT 5: /api/reports/gate-pass-closure
      if (pathname.endsWith('/reports/gate-pass-closure')) {
        let closedList = dynamicPasses.filter(p => p.gatePassStatus === 'CLOSED' || p.returnStatus === 'FULLY_RETURNED');
        closedList = filterByDates(closedList, 'date');

        if (params.party && params.party !== 'All') {
          closedList = closedList.filter(p => p.companyName === params.party);
        }
        if (params.gatePassNumber && params.gatePassNumber.trim()) {
          const q = params.gatePassNumber.trim().toLowerCase();
          closedList = closedList.filter(p => p.gatePassNumber.toLowerCase().includes(q));
        }

        const rows = closedList.map(p => {
          const passDate = new Date(p.date);
          const closeDate = new Date(p.closureDate || p.date);
          const daysToClose = Math.max(0, Math.floor((closeDate - passDate) / (1000 * 60 * 60 * 24)));
          const finalInw = p.finalInwardNumber && p.finalInwardNumber !== '-' 
            ? p.finalInwardNumber 
            : (p.inwardReceipts && p.inwardReceipts.length > 0 
                ? (p.inwardReceipts[p.inwardReceipts.length - 1].inwardNumber || p.inwardReceipts[p.inwardReceipts.length - 1].inwardNo) 
                : '-');

          return {
            _id: p._id,
            gatePassNumber: p.gatePassNumber,
            date: p.date,
            closureDate: p.closureDate,
            daysToClose,
            totalDaysToClose: daysToClose,
            party: p.companyName,
            companyName: p.companyName,
            partyName: p.companyName,
            totalQuantity: p.totalQuantity,
            originalReturnableQuantity: p.returnableQuantity,
            returnedQuantity: p.returnedQuantity,
            totalReturnedQuantity: p.returnedQuantity,
            finalInwardNumber: finalInw,
            returnStatus: p.returnStatus || 'CLOSED',
            gatePassStatus: p.gatePassStatus || 'CLOSED',
            closedBy: p.approvedBy || p.createdBy || 'Store Executive'
          };
        });

        rows.sort((a, b) => new Date(b.closureDate || b.date) - new Date(a.closureDate || a.date));

        const kpis = {
          totalClosedPasses: rows.length,
          totalClosedQuantity: rows.reduce((s, r) => s + r.returnedQuantity, 0),
          avgDaysToClose: rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.daysToClose, 0) / rows.length) : 0
        };

        const totalItems = rows.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = rows.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }

      // REPORT 6: /api/reports/party-summary
      if (pathname.endsWith('/reports/party-summary')) {
        const partyMap = {};
        dynamicPasses.forEach(p => {
          const party = p.companyName || 'General';
          if (!partyMap[party]) {
            partyMap[party] = {
              _id: party,
              party,
              partyName: party,
              totalGatePasses: 0,
              totalInwards: 0,
              totalReturnableQty: 0,
              totalReturnedQty: 0,
              totalPendingQty: 0,
              totalTaxableAmount: 0,
              totalGstAmount: 0,
              grandTotal: 0,
              pendingPasses: 0,
              closedPasses: 0
            };
          }
          partyMap[party].totalGatePasses += 1;
          partyMap[party].totalReturnableQty += p.returnableQuantity;
          partyMap[party].totalReturnedQty += p.returnedQuantity;
          partyMap[party].totalPendingQty += p.balanceReturnableQuantity;
          partyMap[party].totalTaxableAmount += p.taxableAmount;
          partyMap[party].totalGstAmount += p.totalGst;
          partyMap[party].grandTotal += p.grandTotal;
          partyMap[party].totalInwards += p.receiptCount;
          if (p.gatePassStatus === 'CLOSED' || p.returnStatus === 'FULLY_RETURNED') {
            partyMap[party].closedPasses += 1;
          } else {
            partyMap[party].pendingPasses += 1;
          }
        });

        let rows = Object.values(partyMap).map(r => ({
          _id: r.party,
          party: r.party,
          partyName: r.partyName,
          totalGatePasses: r.totalGatePasses,
          openGatePasses: r.pendingPasses,
          pendingPasses: r.pendingPasses,
          closedGatePasses: r.closedPasses,
          closedPasses: r.closedPasses,
          totalReturnableQuantity: r.totalReturnableQty,
          totalReturnedQuantity: r.totalReturnedQty,
          totalPendingQuantity: r.totalPendingQty,
          totalPendingQty: r.totalPendingQty,
          taxableAmount: Math.round(r.totalTaxableAmount * 100) / 100,
          gstPercentage: 18,
          totalGst: Math.round(r.totalGstAmount * 100) / 100,
          totalGrandTotal: Math.round(r.grandTotal * 100) / 100,
          grandTotal: Math.round(r.grandTotal * 100) / 100
        }));

        if (params.party && params.party !== 'All') {
          rows = rows.filter(r => r.partyName === params.party);
        }
        rows.sort((a, b) => b.totalGatePasses - a.totalGatePasses);

        const kpis = {
          totalParties: rows.length,
          totalGatePasses: rows.reduce((s, r) => s + r.totalGatePasses, 0),
          totalReturnableQuantity: rows.reduce((s, r) => s + r.totalReturnableQuantity, 0),
          totalReturnedQuantity: rows.reduce((s, r) => s + r.totalReturnedQuantity, 0),
          totalPendingQuantity: rows.reduce((s, r) => s + r.totalPendingQuantity, 0),
          grandTotal: Math.round(rows.reduce((s, r) => s + r.grandTotal, 0) * 100) / 100
        };

        const totalItems = rows.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = rows.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }

      // REPORT 7: /api/reports/combined
      if (pathname.endsWith('/reports/combined')) {
        let rows = [];
        dynamicPasses.forEach(p => {
          (p.items || []).filter(it => it.returnable).forEach((it, idx) => {
            const allocs = it.allocations && it.allocations.length > 0 ? it.allocations : [];
            if (allocs.length > 0) {
              allocs.forEach((alloc, aIdx) => {
                const recQty = Number(alloc.receivedQuantity || 0);
                const rateVal = Number(alloc.rate) || Number(it.rate) || 0;
                const taxable = (alloc.taxableAmount !== undefined && alloc.taxableAmount !== null && Number(alloc.taxableAmount) > 0)
                  ? Number(alloc.taxableAmount)
                  : Math.round(recQty * rateVal * 100) / 100;
                const gstPct = Number(alloc.gstPercentage ?? 18);
                const gstAmt = (alloc.gstAmount !== undefined && alloc.gstAmount !== null && Number(alloc.gstAmount) > 0)
                  ? Number(alloc.gstAmount)
                  : Math.round(taxable * (gstPct / 100) * 100) / 100;
                const grandTotal = (alloc.totalAmount !== undefined && alloc.totalAmount !== null && Number(alloc.totalAmount) > 0)
                  ? Number(alloc.totalAmount)
                  : Math.round((taxable + gstAmt) * 100) / 100;

                rows.push({
                  _id: `${p._id}_${idx}_${aIdx}`,
                  gatePassId: p._id,
                  gatePassNumber: p.gatePassNumber,
                  date: p.date,
                  party: p.companyName,
                  companyName: p.companyName,
                  partyName: p.companyName,
                  itemDescription: it.description,
                  itemName: it.description,
                  category: it.category,
                  originalQuantity: it.originalQuantity,
                  returnableQuantity: it.originalQuantity,
                  returnedQuantity: it.returnedQuantity,
                  balanceQuantity: it.balanceQuantity,
                  unit: it.unit,
                  inwardNumber: alloc.inwardNumber || 'INW',
                  inwardDate: alloc.inwardDate,
                  gateEntryNumber: alloc.gateEntryNumber || '',
                  challanInvoiceNumber: alloc.challanInvoiceNumber || '',
                  receivedQuantity: recQty,
                  rate: rateVal,
                  taxableAmount: taxable,
                  gstPercentage: gstPct,
                  gstAmount: gstAmt,
                  totalGst: gstAmt,
                  grandTotal,
                  returnStatus: it.itemReturnStatus,
                  gatePassStatus: p.gatePassStatus
                });
              });
            } else {
              rows.push({
                _id: `${p._id}_${idx}_0`,
                gatePassId: p._id,
                gatePassNumber: p.gatePassNumber,
                date: p.date,
                party: p.companyName,
                companyName: p.companyName,
                partyName: p.companyName,
                itemDescription: it.description,
                itemName: it.description,
                category: it.category,
                originalQuantity: it.originalQuantity,
                returnableQuantity: it.originalQuantity,
                returnedQuantity: 0,
                balanceQuantity: it.balanceQuantity,
                unit: it.unit,
                inwardNumber: 'Pending Inward',
                inwardDate: null,
                gateEntryNumber: '-',
                challanInvoiceNumber: '-',
                receivedQuantity: 0,
                rate: Number(it.rate) || 0,
                taxableAmount: 0,
                gstPercentage: 18,
                gstAmount: 0,
                totalGst: 0,
                grandTotal: 0,
                returnStatus: it.itemReturnStatus,
                gatePassStatus: p.gatePassStatus
              });
            }
          });
        });

        rows = filterByDates(rows, 'date');
        if (params.party && params.party !== 'All') {
          rows = rows.filter(r => r.companyName === params.party);
        }
        if (params.returnStatus && params.returnStatus !== 'All') {
          rows = rows.filter(r => r.returnStatus === params.returnStatus);
        }
        if (params.gatePassNumber && params.gatePassNumber.trim()) {
          const q = params.gatePassNumber.trim().toLowerCase();
          rows = rows.filter(r => r.gatePassNumber.toLowerCase().includes(q));
        }

        rows.sort((a, b) => new Date(b.date) - new Date(a.date));

        const kpis = {
          totalItems: rows.length,
          totalOriginalQty: rows.reduce((s, r) => s + r.originalQuantity, 0),
          totalReturnedQty: rows.reduce((s, r) => s + r.returnedQuantity, 0),
          totalPendingQty: rows.reduce((s, r) => s + r.balanceQuantity, 0),
          fullyReturnedCount: rows.filter(r => r.returnStatus === 'FULLY_RETURNED').length,
          pendingCount: rows.filter(r => r.returnStatus === 'PENDING').length
        };

        const totalItems = rows.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        const paginated = rows.slice((page - 1) * pageSize, page * pageSize);

        return new Response(JSON.stringify({
          success: true,
          data: paginated,
          records: paginated,
          kpis,
          pagination: { totalItems, currentPage: page, pageSize, totalPages }
        }), { headers: corsHeaders });
      }
    }

    // Fallback operational endpoints
    return new Response(JSON.stringify({ success: true, message: 'Maruti Denim Edge API active', users: [], roles: [], gatePasses: [], data: [] }), { headers: corsHeaders });

  } catch (err) {
    return new Response(JSON.stringify({ success: false, message: 'Cloudflare Edge API Error', error: err.message }), { status: 500, headers: corsHeaders });
  }
}
