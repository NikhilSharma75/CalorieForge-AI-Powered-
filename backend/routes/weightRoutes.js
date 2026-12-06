const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const {
  addWeightLog,
  getTodayWeight,
  getWeightHistory,
  updateWeightLog,
  deleteWeightLog,
  getWeightProgress
} = require('../controllers/weightLogController');

// All routes require authentication
router.use(auth);
router.param('id', validateObjectId);

// Add weight entry
router.post('/add', addWeightLog);

// Get today's weight
router.get('/today', getTodayWeight);

// Get weight history
router.get('/history', getWeightHistory);

// Get weight progress for charts
router.get('/progress', getWeightProgress);

// Update weight entry
router.put('/:id', updateWeightLog);

// Delete weight entry
router.delete('/:id', deleteWeightLog);

module.exports = router;