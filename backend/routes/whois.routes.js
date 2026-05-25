const express = require('express');
const router = express.Router();
const { getWhois } = require('../controllers/whois.controller');

router.get('/:domain', getWhois);

module.exports = router;
