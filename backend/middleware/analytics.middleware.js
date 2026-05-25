const ApiMetric = require('../models/ApiMetric');
const { isDbReady } = require('../config/db');

const trackAnalytics = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    if (!isDbReady()) return;
    const durationMs = Date.now() - start;
    ApiMetric.create({
      route: req.route?.path || req.path,
      method: req.method,
      statusCode: res.statusCode,
      durationMs,
      userId: req.user?._id,
      queryTarget: req.params?.ip || req.params?.domain || req.body?.ip,
      cached: Boolean(res.locals.cached),
    }).catch(() => {});
  });

  next();
};

module.exports = { trackAnalytics };
