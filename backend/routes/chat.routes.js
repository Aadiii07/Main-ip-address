const express = require('express');
const router = express.Router();
const { handleChat, handleChatStream, exportSession } = require('../controllers/chat.controller');
const asyncHandler = require('../utils/asyncHandler');

// Standard chat (full response)
router.post('/', asyncHandler(handleChat));

// Streaming chat via SSE
router.post('/stream', handleChatStream);

// Export session history
router.get('/export', asyncHandler(exportSession));

module.exports = router;
