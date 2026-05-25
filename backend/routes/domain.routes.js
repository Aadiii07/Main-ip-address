const express = require('express');
const router = express.Router();
const { resolveDomain } = require('../controllers/domain.controller');
const { optionalAuth } = require('../middleware/auth.middleware');
const { guestSearchLimit } = require('../middleware/guestSearch.middleware');

router.get('/:domain', optionalAuth, guestSearchLimit, resolveDomain);

module.exports = router;
