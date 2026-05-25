const express = require('express');
const router = express.Router();
const { getDashboard } = require('../controllers/analytics.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/admin.middleware');

router.use(authenticate, requireAdmin);
router.get('/dashboard', getDashboard);

module.exports = router;
