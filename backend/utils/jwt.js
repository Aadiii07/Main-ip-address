const jwt = require('jsonwebtoken');

const getSecret = (key, fallback) => {
  const val = process.env[key];
  if (!val) throw new Error(`${key} is not configured`);
  return val;
};

const signAccessToken = (payload) =>
  jwt.sign(
    { id: String(payload.id), email: payload.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
  );

const signRefreshToken = (payload) =>
  jwt.sign(
    { id: String(payload.id), email: payload.email },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.JWT_REFRESH_SECRET);

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
