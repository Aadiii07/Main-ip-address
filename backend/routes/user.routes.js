const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  getSearchHistory,
  toggleFavorite,
  getAnalytics,
} = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);
router.get('/history', getSearchHistory);
router.post('/favorites', toggleFavorite);
router.get('/analytics', getAnalytics);

module.exports = router;
