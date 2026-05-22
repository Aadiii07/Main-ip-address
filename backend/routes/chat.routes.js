const express = require('express');
const router = express.Router();
const { handleChat } = require('../controllers/chat.controller');

// Handle chat messages
router.post('/', handleChat);

module.exports = router;
