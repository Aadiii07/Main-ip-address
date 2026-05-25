const crypto = require('crypto');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { validateRegister, validateLogin } = require('../validators/auth.validator');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { success, fail } = require('../utils/apiResponse');
const { isDbReady } = require('../config/db');

const cookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: maxAgeMs,
  path: '/',
});

const serializeUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role || 'user',
  favorites: user.favorites || [],
  preferences: user.preferences || {},
  searchCount: user.searchCount || 0,
});

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));
  res.cookie('refreshToken', refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));
};

const clearAuthCookies = (res) => {
  res.clearCookie('accessToken', { path: '/', sameSite: 'lax' });
  res.clearCookie('refreshToken', { path: '/', sameSite: 'lax' });
};

const register = async (req, res) => {
  try {
    if (!isDbReady()) {
      return fail(
        res,
        'Database is not connected. Start MongoDB and set MONGODB_URI in backend/.env',
        503
      );
    }

    const errors = validateRegister(req.body);
    if (errors.length) return fail(res, errors.join(', '), 400);

    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) return fail(res, 'Email already registered', 409);

    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const isAdmin = adminEmail && normalizedEmail === adminEmail;

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: isAdmin ? 'admin' : 'user',
    });

    const payload = { id: String(user._id), email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await RefreshToken.create({
      userId: user._id,
      tokenHash: crypto.createHash('sha256').update(refreshToken).digest('hex'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setAuthCookies(res, accessToken, refreshToken);

    return success(
      res,
      { user: serializeUser(user), accessToken, refreshToken },
      201
    );
  } catch (error) {
    if (error.code === 11000) {
      return fail(res, 'Email already registered', 409);
    }
    console.error('Register error:', error);
    return fail(res, error.message || 'Registration failed', 500);
  }
};

const login = async (req, res) => {
  try {
    if (!isDbReady()) {
      return fail(
        res,
        'Database is not connected. Start MongoDB and set MONGODB_URI in backend/.env',
        503
      );
    }

    const errors = validateLogin(req.body);
    if (errors.length) return fail(res, errors.join(', '), 400);

    const normalizedEmail = req.body.email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(req.body.password))) {
      return fail(res, 'Invalid email or password', 401);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const payload = { id: String(user._id), email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await RefreshToken.create({
      userId: user._id,
      tokenHash: crypto.createHash('sha256').update(refreshToken).digest('hex'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setAuthCookies(res, accessToken, refreshToken);

    return success(res, {
      user: serializeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error('Login error:', error);
    return fail(res, error.message || 'Login failed', 500);
  }
};

const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken && isDbReady()) {
      const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await RefreshToken.deleteOne({ tokenHash: hash });
    }
    clearAuthCookies(res);
    return success(res, { message: 'Logged out' });
  } catch (error) {
    return fail(res, error.message, 500);
  }
};

const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) return fail(res, 'Refresh token missing', 401);

    const decoded = verifyRefreshToken(token);

    if (isDbReady()) {
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      const stored = await RefreshToken.findOne({
        tokenHash: hash,
        userId: decoded.id,
      });
      if (!stored || stored.expiresAt < new Date()) {
        return fail(res, 'Invalid refresh session', 401);
      }
    }

    const accessToken = signAccessToken({
      id: decoded.id,
      email: decoded.email,
    });
    res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));

    return success(res, { accessToken });
  } catch (error) {
    return fail(res, 'Invalid refresh token', 401);
  }
};

const me = async (req, res) => {
  if (!req.user) {
    return success(res, { user: null });
  }

  const u = req.user;
  return success(res, {
    user: {
      id: String(u._id || u.id),
      name: u.name,
      email: u.email,
      role: u.role || 'user',
      favorites: u.favorites || [],
      preferences: u.preferences || {},
      searchCount: u.searchCount || 0,
    },
  });
};

module.exports = { register, login, logout, refresh, me };
