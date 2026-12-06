const WeightLog = require('../models/WeightLog');
const User = require('../models/User'); // ← Add this import
const { toStoredDate } = require('../utils/dateUtils');

// @desc    Add weight entry
// @route   POST /api/weight/add
// @access  Private
const addWeightLog = async (req, res) => {
  try {
    const { weight, notes, date } = req.body;

    if (!weight) {
      return res.status(400).json({
        success: false,
        message: 'Weight is required'
      });
    }

    const weightLog = new WeightLog({
      userId: req.user.id,
      weight: Number(weight),
      notes: notes || null,
      date: toStoredDate(date)
    });

    await weightLog.save();

    // Update user's current weight - FIXED: Use User model directly
    const latest = await WeightLog.findOne({ userId: req.user.id }).sort({ date: -1 });
    if (latest) await User.findByIdAndUpdate(req.user.id, { weight: latest.weight });

    res.status(201).json({
      success: true,
      message: 'Weight logged successfully',
      data: weightLog
    });

  } catch (error) {
    console.error('Add weight error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(', ') });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to add weight entry'
    });
  }
};

// @desc    Get today's weight entry
// @route   GET /api/weight/today
// @access  Private
const getTodayWeight = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const weightLog = await WeightLog.findOne({
      userId: req.user.id,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ date: -1 });

    res.json({
      success: true,
      data: weightLog || null
    });

  } catch (error) {
    console.error('Get today weight error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get today\'s weight'
    });
  }
};

// @desc    Get weight history
// @route   GET /api/weight/history?days=30
// @access  Private
const getWeightHistory = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const weightLogs = await WeightLog.find({
      userId: req.user.id,
      date: { $gte: startDate }
    }).sort({ date: -1 });

    // Calculate stats
    const firstWeight = weightLogs[weightLogs.length - 1]?.weight || null;
    const currentWeight = weightLogs[0]?.weight || null;
    const totalLost = firstWeight && currentWeight ? (firstWeight - currentWeight).toFixed(1) : null;

    res.json({
      success: true,
      data: weightLogs,
      stats: {
        firstWeight,
        currentWeight,
        totalLost: totalLost > 0 ? `-${totalLost}` : totalLost < 0 ? `+${Math.abs(totalLost)}` : '0',
        totalEntries: weightLogs.length
      }
    });

  } catch (error) {
    console.error('Get weight history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get weight history'
    });
  }
};

// @desc    Update weight entry
// @route   PUT /api/weight/:id
// @access  Private
const updateWeightLog = async (req, res) => {
  try {
    const { id } = req.params;
    const { weight, notes, date } = req.body;

    const weightLog = await WeightLog.findOne({
      _id: id,
      userId: req.user.id
    });

    if (!weightLog) {
      return res.status(404).json({
        success: false,
        message: 'Weight entry not found'
      });
    }

    if (weight) weightLog.weight = Number(weight);
    if (notes !== undefined) weightLog.notes = notes;
    if (date) weightLog.date = date;

    await weightLog.save();

    // Update user's current weight if this is the latest entry - FIXED
    const latestEntry = await WeightLog.findOne({ userId: req.user.id }).sort({ date: -1 });
    if (latestEntry && latestEntry._id.toString() === weightLog._id.toString()) {
      await User.findByIdAndUpdate(req.user.id, { weight: latestEntry.weight });
    }

    res.json({
      success: true,
      message: 'Weight entry updated successfully',
      data: weightLog
    });

  } catch (error) {
    console.error('Update weight error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(', ') });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to update weight entry'
    });
  }
};

// @desc    Delete weight entry
// @route   DELETE /api/weight/:id
// @access  Private
const deleteWeightLog = async (req, res) => {
  try {
    const { id } = req.params;

    const weightLog = await WeightLog.findOneAndDelete({
      _id: id,
      userId: req.user.id
    });

    if (!weightLog) {
      return res.status(404).json({
        success: false,
        message: 'Weight entry not found'
      });
    }

    // Update user's current weight to the latest remaining entry - FIXED
    const latestEntry = await WeightLog.findOne({ userId: req.user.id }).sort({ date: -1 });
    await User.findByIdAndUpdate(req.user.id, { 
      weight: latestEntry ? latestEntry.weight : null 
    });

    res.json({
      success: true,
      message: 'Weight entry deleted successfully'
    });

  } catch (error) {
    console.error('Delete weight error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete weight entry'
    });
  }
};

// @desc    Get weight progress (for charts)
// @route   GET /api/weight/progress?days=30
// @access  Private
const getWeightProgress = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const weightLogs = await WeightLog.find({
      userId: req.user.id,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    const labels = weightLogs.map(log => 
      new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    );
    const weights = weightLogs.map(log => log.weight);

    res.json({
      success: true,
      labels,
      weights,
      totalEntries: weightLogs.length
    });

  } catch (error) {
    console.error('Get weight progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get weight progress'
    });
  }
};

module.exports = {
  addWeightLog,
  getTodayWeight,
  getWeightHistory,
  updateWeightLog,
  deleteWeightLog,
  getWeightProgress
};