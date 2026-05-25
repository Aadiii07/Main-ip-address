const AuditLog = require('../models/AuditLog');
const { isDbReady } = require('../config/db');

const audit =
  (action, resource = '') =>
  (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = (body) => {
      if (isDbReady()) {
        AuditLog.create({
          action,
          resource,
          userId: req.user?._id,
          metadata: {
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            success: body?.success,
          },
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'],
          status: res.statusCode < 400 ? 'success' : 'failure',
        }).catch((err) => console.warn('Audit log failed:', err.message));
      }
      return originalJson(body);
    };

    next();
  };

const logAudit = async (payload) => {
  if (!isDbReady()) return;
  try {
    await AuditLog.create(payload);
  } catch (err) {
    console.warn('Audit log failed:', err.message);
  }
};

module.exports = { audit, logAudit };
