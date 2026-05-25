const { fail } = require('../utils/apiResponse');

const requireAdmin = (req, res, next) => {
  if (!req.user) return fail(res, 'Authentication required', 401);
  if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403);
  next();
};

module.exports = { requireAdmin };
