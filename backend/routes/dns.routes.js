const express = require('express');
const router = express.Router();
const { getDns } = require('../controllers/dns.controller');

router.get('/:domain', getDns);

module.exports = router;
