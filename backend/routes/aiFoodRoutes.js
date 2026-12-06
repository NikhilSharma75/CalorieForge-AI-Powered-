const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { sanitizeBody } = require('../middleware/sanitize');
const {
  analyzeFood,
  analyzeAndSaveFood,
  getAISuggestions
} = require('../controllers/aiFoodController');

// All routes require authentication
router.use(auth);
// User text ends up in AI prompts: cap every string field.
router.use((req, res, next) => (req.path.endsWith('/save') ? next() : sanitizeBody(1000)(req, res, next)));

// Analyze food from description (does not save)
router.post('/analyze-food', analyzeFood);

// Analyze and save food in one step
router.post('/analyze-and-save', analyzeAndSaveFood);

// Get AI suggestions based on eating history
router.get('/suggestions', getAISuggestions);

module.exports = router;