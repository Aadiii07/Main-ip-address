const express = require('express');
const router = express.Router();
const { getIpIntelligence } = require('../controllers/ip.controller');

// Get intelligence for a specific IP (or requesting IP if omitted)
router.get('/', getIpIntelligence);
router.get('/:ip', getIpIntelligence);

module.exports = router;
