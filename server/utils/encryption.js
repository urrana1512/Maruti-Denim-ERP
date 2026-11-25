const CryptoJS = require('crypto-js');

const ENCRYPTION_KEY = process.env.ENCRYPTION_SECRET || 'change_this_encryption_secret_in_env';
const ENC_PREFIX = 'ENC::';

/**
 * Encrypt a plain text string into AES-256 ciphertext
 */
function encryptText(plainText) {
  if (plainText === null || plainText === undefined || plainText === '') {
    return plainText;
  }
  const str = String(plainText);
  if (str.startsWith(ENC_PREFIX)) {
    return str; // Already encrypted
  }
  const encrypted = CryptoJS.AES.encrypt(str, ENCRYPTION_KEY).toString();
  return `${ENC_PREFIX}${encrypted}`;
}

/**
 * Decrypt an AES-256 ciphertext back to plain text
 */
function decryptText(cipherText) {
  if (typeof cipherText !== 'string' || !cipherText.startsWith(ENC_PREFIX)) {
    return cipherText;
  }
  try {
    const rawCipher = cipherText.replace(ENC_PREFIX, '');
    const bytes = CryptoJS.AES.decrypt(rawCipher, ENCRYPTION_KEY);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted || cipherText;
  } catch (err) {
    console.warn('[Encryption] Failed to decrypt value:', err.message);
    return cipherText;
  }
}

/**
 * Recursively encrypt object properties
 */
function encryptData(data) {
  if (data === null || data === undefined) return data;
  if (typeof data === 'number' || typeof data === 'boolean') return data;
  if (data instanceof Date) return data.toISOString();

  if (typeof data === 'string') {
    return encryptText(data);
  }

  if (Array.isArray(data)) {
    return data.map(item => encryptData(item));
  }

  if (typeof data === 'object') {
    const encryptedObj = {};
    for (const [key, value] of Object.entries(data)) {
      // Do not encrypt id, _id, email, timestamps, companyCode, status, role codes, permissions arrays, purpose
      if (['_id', 'id', 'email', 'companyCode', 'status', 'gatePassStatus', 'returnStatus', 'role', 'roleCode', 'roleName', 'permissions', 'createdAt', 'updatedAt', 'code', 'dbName', 'purpose'].includes(key)) {
        encryptedObj[key] = value;
      } else {
        encryptedObj[key] = encryptData(value);
      }
    }
    return encryptedObj;
  }

  return data;
}

/**
 * Recursively decrypt object properties
 */
function decryptData(data) {
  if (data === null || data === undefined) return data;
  if (typeof data === 'number' || typeof data === 'boolean') return data;

  if (typeof data === 'string') {
    return decryptText(data);
  }

  if (Array.isArray(data)) {
    return data.map(item => decryptData(item));
  }

  if (typeof data === 'object') {
    const decryptedObj = {};
    for (const [key, value] of Object.entries(data)) {
      decryptedObj[key] = decryptData(value);
    }
    return decryptedObj;
  }

  return data;
}

module.exports = {
  encryptText,
  decryptText,
  encryptData,
  decryptData
};
