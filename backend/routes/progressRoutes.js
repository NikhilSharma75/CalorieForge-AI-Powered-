const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getWeightProgress,
  getCalorieProgress,
  getMacroDistribution,
  getWorkoutProgress,
  getAllProgress
} = require('../controllers/progressController');

// All routes require authentication
router.use(auth);

// Get weight progress for chart
router.get('/weight', getWeightProgress);

// Get calorie progress for chart
router.get('/calories', getCalorieProgress);

// Get macro distribution
router.get('/macros', getMacroDistribution);

// Get workout progress
router.get('/workouts', getWorkoutProgress);

// Get all progress data in one request
router.get('/all', getAllProgress);

module.exports = router;