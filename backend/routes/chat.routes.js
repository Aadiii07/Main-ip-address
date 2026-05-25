const express = require('express');
const router = express.Router();
const { handleChat } = require('../controllers/chat.controller');
const asyncHandler = require('../utils/asyncHandler');

router.post('/', asyncHandler(handleChat));

module.exports = router;
