const express = require('express');
const router = express.Router();
const { getSummary, getModels } = require('../controllers/ai.controller');
const { speak } = require('../controllers/tts.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
const { guestSearchLimit } = require('../middleware/guestSearch.middleware');

router.get('/models', getModels);
router.post('/tts', optionalAuth, speak);
router.post('/summary', optionalAuth, guestSearchLimit, getSummary);

module.exports = router;
