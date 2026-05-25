const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_API_MAX || '300', 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_AUTH_MAX || '50', 10),
  message: { success: false, message: 'Too many authentication attempts.' },
});

const ipLookupLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_IP_MAX || '60', 10),
  message: { success: false, message: 'IP lookup rate limit exceeded.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_AI_MAX || '20', 10),
  message: { success: false, message: 'AI request rate limit exceeded.' },
});

module.exports = { apiLimiter, authLimiter, ipLookupLimiter, aiLimiter };
