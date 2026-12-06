const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getDashboardStats,
  getQuickStats,
  getRecentActivity
} = require('../controllers/dashboardController');

// All routes require authentication
router.use(auth);

// Get complete dashboard stats
router.get('/stats', getDashboardStats);

// Get quick stats for dashboard cards
router.get('/quick-stats', getQuickStats);

// Get recent activity feed
router.get('/recent-activity', getRecentActivity);

module.exports = router;