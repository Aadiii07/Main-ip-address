const express = require('express');
const router = express.Router();
const { getIpIntelligence, analyzeIpFull, getThreatOnly } = require('../controllers/ip.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
const { guestSearchLimit } = require('../middleware/guestSearch.middleware');
const { validate } = require('../middleware/validate.middleware');
const { ipParamRules, analyzeBodyRules } = require('../validators/ip.validator');

router.get('/', optionalAuth, guestSearchLimit, getIpIntelligence);
router.post('/analyze', optionalAuth, guestSearchLimit, analyzeBodyRules, validate, analyzeIpFull);
router.get('/:ip/threat', optionalAuth, guestSearchLimit, ipParamRules, validate, getThreatOnly);
router.get('/:ip', optionalAuth, guestSearchLimit, ipParamRules, validate, getIpIntelligence);

module.exports = router;
