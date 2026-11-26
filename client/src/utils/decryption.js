import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = import.meta.env.VITE_ENCRYPTION_SECRET || 'change_this_encryption_secret_in_env';
const ENC_PREFIX = 'ENC::';

export function decryptText(cipherText) {
  if (typeof cipherText !== 'string' || !cipherText.startsWith(ENC_PREFIX)) {
    return cipherText || '';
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

export function decryptUserFields(userObj) {
  if (!userObj || typeof userObj !== 'object') return userObj;

  const copy = { ...userObj };
  if (copy.name) copy.name = decryptText(copy.name);
  if (copy.fullName) copy.fullName = decryptText(copy.fullName);
  if (copy.email) copy.email = decryptText(copy.email);
  if (copy.phone) copy.phone = decryptText(copy.phone);
  if (copy.department) copy.department = decryptText(copy.department);
  if (copy.designation) copy.designation = decryptText(copy.designation);

  return copy;
}
