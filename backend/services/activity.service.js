const LiveActivity = require('../models/LiveActivity');
const { isDbReady } = require('../config/db');

let broadcastFn = null;

const setBroadcast = (fn) => {
  broadcastFn = fn;
};

const recordActivity = async (payload) => {
  if (!isDbReady()) return null;

  const activity = await LiveActivity.create(payload);

  if (broadcastFn) {
    broadcastFn({
      type: 'lookup',
      data: {
        id: activity._id,
        query: activity.query,
        queryType: activity.queryType,
        ip: activity.ip,
        riskLevel: activity.riskLevel,
        countryCode: activity.countryCode,
        timestamp: activity.createdAt,
      },
    });
  }

  return activity;
};

module.exports = { recordActivity, setBroadcast };
