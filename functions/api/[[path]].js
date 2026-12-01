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