import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = import.meta.env.VITE_ENCRYPTION_SECRET || 'change_this_encryption_secret_in_env';
const ENC_PREFIX = 'ENC::';

export function encryptText(plainText) {
  if (plainText === null || plainText === undefined || plainText === '') {
    return plainText;
  }
  const str = String(plainText);
  if (str.startsWith(ENC_PREFIX)) {
    return str;
  }
  const encrypted = CryptoJS.AES.encrypt(str, ENCRYPTION_KEY).toString();
  return `${ENC_PREFIX}${encrypted}`;
}

export function decryptText(cipherText) {
  if (typeof cipherText !== 'string' || !cipherText.startsWith(ENC_PREFIX)) {
    return cipherText;
  }
  try {
    const rawCipher = cipherText.replace(ENC_PREFIX, '');
    const bytes = CryptoJS.AES.decrypt(rawCipher, ENCRYPTION_KEY);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted || cipherText;
  } catch (err) {
    return cipherText;
  }
}

export function encryptData(data) {
  if (data === null || data === undefined) return data;
  if (typeof data === 'number' || typeof data === 'boolean') return data;

  if (typeof data === 'string') {
    return encryptText(data);
  }

  if (Array.isArray(data)) {
    return data.map(item => encryptData(item));
  }

  if (typeof data === 'object') {
    const encryptedObj = {};
    for (const [key, value] of Object.entries(data)) {
      if (['_id', 'id', 'companyCode', 'status', 'gatePassStatus', 'returnStatus', 'role', 'roleCode', 'roleName', 'permissions', 'createdAt', 'updatedAt', 'code'].includes(key)) {
        encryptedObj[key] = value;
      } else {
        encryptedObj[key] = encryptData(value);
      }
    }
    return encryptedObj;
  }

  return data;
}

export function decryptData(data) {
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
