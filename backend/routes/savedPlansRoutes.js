const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getSavedPlans,
  getSavedPlanById,
  updateSavedPlan,
  deleteSavedPlan
} = require('../controllers/savedPlansController');

// All routes require authentication
router.use(auth);
router.param('id', validateObjectId);

// Get all saved plans (with optional type filter)
router.get('/', getSavedPlans);

// Get single saved plan
router.get('/:id', getSavedPlanById);

// Update saved plan
router.put('/:id', updateSavedPlan);

// Delete saved plan
router.delete('/:id', deleteSavedPlan);

module.exports = router;