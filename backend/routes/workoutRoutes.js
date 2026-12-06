const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const {
  addWorkoutLog,
  getTodayWorkouts,
  getWorkoutsByDate,
  getWorkoutsByRange,
  updateWorkoutLog,
  deleteWorkoutLog,
  getWeeklyWorkoutSummary
} = require('../controllers/workoutLogController');

// All routes require authentication
router.use(auth);
router.param('id', validateObjectId);

// Add workout log
router.post('/add', addWorkoutLog);

// Get today's workouts
router.get('/today', getTodayWorkouts);

// Get workouts by date
router.get('/date/:date', getWorkoutsByDate);

// Get workouts by date range
router.get('/range', getWorkoutsByRange);

// Get weekly summary
router.get('/weekly-summary', getWeeklyWorkoutSummary);

// Update workout log
router.put('/:id', updateWorkoutLog);

// Delete workout log
router.delete('/:id', deleteWorkoutLog);

module.exports = router;