const express = require('express');
const router = express.Router();
const {
  saveReport,
  getReports,
  getReport,
  deleteReport,
  exportPdf,
} = require('../controllers/reports.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');

router.post('/export/pdf', optionalAuth, exportPdf);
router.use(authenticate);
router.post('/save', saveReport);
router.get('/', getReports);
router.get('/:id', getReport);
router.delete('/:id', deleteReport);

module.exports = router;
