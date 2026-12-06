const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { sanitizeBody } = require('../middleware/sanitize');
const {
  generateDietPlan,
  saveDietPlan,
  getDailySuggestions
} = require('../controllers/aiDietController');

// All routes require authentication
router.use(auth);
// User text ends up in AI prompts: cap every string field.
router.use((req, res, next) => (req.path.endsWith('/save') ? next() : sanitizeBody(1000)(req, res, next)));

// Generate personalized diet plan
router.post('/generate', generateDietPlan);

// Save diet plan
router.post('/save', saveDietPlan);

// Get daily meal suggestions
router.get('/daily-suggestions', getDailySuggestions);

module.exports = router;