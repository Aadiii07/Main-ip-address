const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const ApiMetric = require('../models/ApiMetric');
const { getDashboardStats } = require('../services/analytics.service');
const { success, fail } = require('../utils/apiResponse');
const { isDbReady } = require('../config/db');

const getOverview = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not connected', 503);

  const stats = await getDashboardStats(null, true);
  const [users, recentAudits] = await Promise.all([
    User.find().select('-password').sort({ createdAt: -1 }).limit(50),
    AuditLog.find().sort({ createdAt: -1 }).limit(50),
  ]);

  return success(res, { stats, users, recentAudits });
};

const updateUserRole = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not connected', 503);

  const { userId, role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    return fail(res, 'Invalid role', 400);
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { role },
    { new: true }
  ).select('-password');

  if (!user) return fail(res, 'User not found', 404);
  return success(res, { user });
};

const getAuditLogs = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not connected', 503);

  const logs = await AuditLog.find()
    .sort({ createdAt: -1 })
    .limit(parseInt(req.query.limit || '100', 10));

  return success(res, { logs });
};

const purgeMetrics = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not connected', 503);

  const days = parseInt(req.body.days || '30', 10);
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const result = await ApiMetric.deleteMany({ createdAt: { $lt: cutoff } });

  return success(res, { deleted: result.deletedCount });
};

module.exports = { getOverview, updateUserRole, getAuditLogs, purgeMetrics };
