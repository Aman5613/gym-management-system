const crypto = require('crypto');
const User = require('../models/User');

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const randomAlphanumeric = (length = 6) => {
  let result = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i += 1) {
    result += ALPHANUMERIC[bytes[i] % ALPHANUMERIC.length];
  }
  return result;
};

const generateUniqueReferralCode = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = `GYM${randomAlphanumeric(6)}`;
    const exists = await User.exists({ referralCode: code });
    if (!exists) return code;
  }
  return `GYM${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

const generateUniqueQrToken = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const token = `QR-${crypto.randomBytes(16).toString('hex')}`;
    const exists = await User.exists({ qrToken: token });
    if (!exists) return token;
  }
  return `QR-${crypto.randomUUID()}`;
};

module.exports = {
  generateUniqueReferralCode,
  generateUniqueQrToken,
};
