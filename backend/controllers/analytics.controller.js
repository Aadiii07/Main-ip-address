const { getDashboardStats } = require('../services/analytics.service');
const { success, fail } = require('../utils/apiResponse');
const { isDbReady } = require('../config/db');

const getDashboard = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not connected', 503);
  if (req.user?.role !== 'admin') return fail(res, 'Admin access required', 403);

  const stats = await getDashboardStats(req.user._id, true);

  return success(res, stats);
};

module.exports = { getDashboard };
