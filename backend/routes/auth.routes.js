const express = require('express');
const router = express.Router();
const { register, login, logout, refresh, me } = require('../controllers/auth.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { registerRules, loginRules } = require('../validators/auth.validator');
const { audit } = require('../middleware/audit.middleware');
const asyncHandler = require('../utils/asyncHandler');

router.post('/register', registerRules, validate, audit('auth.register', 'user'), asyncHandler(register));
router.post('/login', loginRules, validate, audit('auth.login', 'user'), asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.post('/refresh', asyncHandler(refresh));
router.get('/me', optionalAuth, asyncHandler(me));
router.get('/profile', authenticate, asyncHandler(me));

module.exports = router;
