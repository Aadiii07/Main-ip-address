const { lookupWhois } = require('../services/whois.service');
const { success, fail } = require('../utils/apiResponse');

const getWhois = async (req, res) => {
  try {
    const data = await lookupWhois(req.params.domain);
    return success(res, data);
  } catch (error) {
    return fail(res, error.message, error.statusCode || 500);
  }
};

module.exports = { getWhois };
