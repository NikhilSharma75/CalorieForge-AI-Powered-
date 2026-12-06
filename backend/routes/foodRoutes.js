const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const {
  addFoodLog,
  getTodayFoodLogs,
  getFoodLogsByDate,
  getFoodLogsByRange,
  updateFoodLog,
  deleteFoodLog,
  getWeeklySummary
} = require('../controllers/foodLogController');

// All routes require authentication
router.use(auth);
router.param('id', validateObjectId);

// Add food log
router.post('/add', addFoodLog);

// Get today's logs
router.get('/today', getTodayFoodLogs);

// Get logs by date
router.get('/date/:date', getFoodLogsByDate);

// Get logs by date range
router.get('/range', getFoodLogsByRange);

// Get weekly summary
router.get('/weekly-summary', getWeeklySummary);

// Update food log
router.put('/:id', updateFoodLog);

// Delete food log
router.delete('/:id', deleteFoodLog);

module.exports = router;