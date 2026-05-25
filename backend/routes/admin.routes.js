const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/admin.middleware');
const {
  getOverview,
  updateUserRole,
  getAuditLogs,
  purgeMetrics,
} = require('../controllers/admin.controller');

router.use(authenticate, requireAdmin);
router.get('/overview', getOverview);
router.get('/audit', getAuditLogs);
router.patch('/users/role', updateUserRole);
router.post('/metrics/purge', purgeMetrics);

module.exports = router;
