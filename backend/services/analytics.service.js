const ApiMetric = require('../models/ApiMetric');
const SearchHistory = require('../models/SearchHistory');
const SavedReport = require('../models/SavedReport');
const User = require('../models/User');
const LiveActivity = require('../models/LiveActivity');
const { isDbReady } = require('../config/db');

const getDashboardStats = async (userId = null, isAdmin = false) => {
  if (!isDbReady()) {
    return { available: false, message: 'Database not connected' };
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const match = isAdmin ? {} : userId ? { userId } : {};

  const [
    totalRequests24h,
    avgDuration,
    routeBreakdown,
    statusBreakdown,
    cacheHits,
    totalUsers,
    totalReports,
    recentActivity,
  ] = await Promise.all([
    ApiMetric.countDocuments({ ...match, createdAt: { $gte: since24h } }),
    ApiMetric.aggregate([
      { $match: { createdAt: { $gte: since24h }, ...(userId && !isAdmin ? { userId } : {}) } },
      { $group: { _id: null, avg: { $avg: '$durationMs' } } },
    ]),
    ApiMetric.aggregate([
      { $match: { createdAt: { $gte: since24h } } },
      { $group: { _id: '$route', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    ApiMetric.aggregate([
      { $match: { createdAt: { $gte: since24h } } },
      { $group: { _id: '$statusCode', count: { $sum: 1 } } },
    ]),
    ApiMetric.countDocuments({ cached: true, createdAt: { $gte: since24h } }),
    isAdmin ? User.countDocuments() : null,
    userId ? SavedReport.countDocuments({ userId }) : null,
    LiveActivity.find().sort({ createdAt: -1 }).limit(20).lean(),
  ]);

  const userStats = userId
    ? await SearchHistory.countDocuments({ userId })
    : null;

  return {
    available: true,
    totalRequests24h,
    avgDurationMs: Math.round(avgDuration[0]?.avg || 0),
    cacheHitRate24h: totalRequests24h
      ? Math.round((cacheHits / totalRequests24h) * 100)
      : 0,
    routeBreakdown: routeBreakdown.map((r) => ({
      route: r._id,
      count: r.count,
    })),
    statusBreakdown: statusBreakdown.map((s) => ({
      status: s._id,
      count: s.count,
    })),
    totalUsers,
    totalReports,
    userSearchCount: userStats,
    recentActivity,
  };
};

module.exports = { getDashboardStats };
