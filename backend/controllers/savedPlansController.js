const SavedPlan = require('../models/SavedPlan');

// @desc    Get all saved plans for user
// @route   GET /api/saved-plans
// @access  Private
const getSavedPlans = async (req, res) => {
  try {
    const { type } = req.query;
    const filter = { userId: req.user.id };
    
    if (type && (type === 'workout' || type === 'diet')) {
      filter.type = type;
    }
    
    const plans = await SavedPlan.find(filter).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: plans,
      count: plans.length
    });
  } catch (error) {
    console.error('Get saved plans error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get saved plans'
    });
  }
};

// @desc    Get single saved plan
// @route   GET /api/saved-plans/:id
// @access  Private
const getSavedPlanById = async (req, res) => {
  try {
    const plan = await SavedPlan.findOne({
      _id: req.params.id,
      userId: req.user.id
    });
    
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    res.json({
      success: true,
      data: plan
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get plan'
    });
  }
};

// @desc    Update saved plan
// @route   PUT /api/saved-plans/:id
// @access  Private
const updateSavedPlan = async (req, res) => {
  try {
    const { title, notes, isFavorite } = req.body;
    
    const plan = await SavedPlan.findOne({
      _id: req.params.id,
      userId: req.user.id
    });
    
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    if (title !== undefined) plan.title = title;
    if (notes !== undefined) plan.notes = notes;
    if (isFavorite !== undefined) plan.isFavorite = isFavorite;
    
    await plan.save();
    
    res.json({
      success: true,
      message: 'Plan updated successfully',
      data: plan
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update plan'
    });
  }
};

// @desc    Delete saved plan
// @route   DELETE /api/saved-plans/:id
// @access  Private
const deleteSavedPlan = async (req, res) => {
  try {
    const plan = await SavedPlan.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });
    
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Plan deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete plan'
    });
  }
};

module.exports = {
  getSavedPlans,
  getSavedPlanById,
  updateSavedPlan,
  deleteSavedPlan
};