const express = require('express');
const router = express.Router();
const { resolveDomain } = require('../controllers/domain.controller');

// Resolve domain intelligence
router.get('/:domain', resolveDomain);

module.exports = router;
