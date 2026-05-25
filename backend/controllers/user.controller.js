const User = require('../models/User');
const SearchHistory = require('../models/SearchHistory');
const { success, fail } = require('../utils/apiResponse');
const { isDbReady } = require('../config/db');

const getProfile = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);
  const user = await User.findById(req.user._id).select('-password');
  return success(res, { user });
};

const updateProfile = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);
  const { name, preferences } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) return fail(res, 'User not found', 404);

  if (name) user.name = name.trim();
  if (preferences) {
    user.preferences = {
      ...user.preferences?.toObject?.() || user.preferences || {},
      ...preferences,
    };
  }

  await user.save();
  const updated = await User.findById(user._id).select('-password');
  return success(res, { user: updated });
};

const getSearchHistory = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);
  const history = await SearchHistory.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  return success(res, { history });
};

const toggleFavorite = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);
  const { ip } = req.body;
  if (!ip) return fail(res, 'IP required', 400);

  const user = await User.findById(req.user._id);
  const idx = user.favorites.indexOf(ip);
  if (idx >= 0) user.favorites.splice(idx, 1);
  else user.favorites.push(ip);
  await user.save();

  return success(res, { favorites: user.favorites });
};

const getAnalytics = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);

  const [totalSearches, recentSearches, favoritesCount] = await Promise.all([
    SearchHistory.countDocuments({ userId: req.user._id }),
    SearchHistory.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10),
    User.findById(req.user._id).then((u) => u.favorites.length),
  ]);

  return success(res, {
    totalSearches,
    favoritesCount,
    recentSearches,
    accountSearchCount: req.user.searchCount,
  });
};

module.exports = {
  getProfile,
  updateProfile,
  getSearchHistory,
  toggleFavorite,
  getAnalytics,
};
