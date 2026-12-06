const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { sanitizeBody } = require('../middleware/sanitize');
const {
  generateWorkoutPlan,
  saveWorkoutPlan
} = require('../controllers/aiWorkoutController');

// All routes require authentication
router.use(auth);
// User text ends up in AI prompts: cap every string field.
router.use((req, res, next) => (req.path.endsWith('/save') ? next() : sanitizeBody(1000)(req, res, next)));

// Generate personalized workout plan
router.post('/generate', generateWorkoutPlan);

// Save workout plan
router.post('/save', saveWorkoutPlan);

module.exports = router;