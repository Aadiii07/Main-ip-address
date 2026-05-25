const { lookupDns } = require('../services/dns.service');
const { success, fail } = require('../utils/apiResponse');

const getDns = async (req, res) => {
  try {
    const data = await lookupDns(req.params.domain);
    return success(res, data);
  } catch (error) {
    return fail(res, error.message, error.statusCode || 500);
  }
};

module.exports = { getDns };
