const { verifyAccessToken } = require('../utils/jwt');
const { fail } = require('../utils/apiResponse');
const User = require('../models/User');
const { isDbReady } = require('../config/db');

const authenticate = async (req, res, next) => {
  try {
    const token =
      req.cookies?.accessToken ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (!token) {
      return fail(res, 'Authentication required', 401);
    }

    const decoded = verifyAccessToken(token);

    if (!isDbReady()) {
      req.user = { id: decoded.id, email: decoded.email };
      return next();
    }

    const user = await User.findById(String(decoded.id)).select('-password');
    if (!user) return fail(res, 'User not found', 401);

    req.user = user;
    next();
  } catch {
    return fail(res, 'Invalid or expired token', 401);
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token =
      req.cookies?.accessToken ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (!token) return next();

    const decoded = verifyAccessToken(token);
    if (isDbReady()) {
      const user = await User.findById(String(decoded.id)).select('-password');
      if (user) req.user = user;
    } else {
      req.user = { id: decoded.id, email: decoded.email };
    }
  } catch {
    // ignore invalid token for optional routes
  }
  next();
};

module.exports = { authenticate, optionalAuth };
