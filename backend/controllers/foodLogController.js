const FoodLog = require('../models/FoodLog');
const { estimateNutrition, NutritionError } = require('../services/nutritionAI');
const { dateKey: toDateKey, parseLocalDate, toStoredDate } = require('../utils/dateUtils');

// @desc    Analyze food description using AI
// @route   POST /api/ai/analyze-food
// @access  Private
const analyzeFood = async (req, res) => {
  try {
    const data = await estimateNutrition(req.body.description);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    if (err instanceof NutritionError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    console.error('[analyzeFood] Unexpected error:', err);
    return res.status(500).json({
      success: false,
      message: 'An unexpected error occurred. Please try manual entry.',
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Add food log entry
// @route   POST /api/food/add
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const addFoodLog = async (req, res) => {
  try {
    const {
      foodName, calories, protein, carbs, fat, fiber,
      servingSize, servingUnit, mealType, source,
      originalDescription, notes, date
    } = req.body;

    if (!foodName || !calories) {
      return res.status(400).json({
        success: false,
        message: 'Food name and calories are required.',
      });
    }

    const foodLog = new FoodLog({
      userId:              req.user.id,
      foodName,
      calories:            Number(calories),
      protein:             protein  ? Number(protein)  : null,
      carbs:               carbs    ? Number(carbs)    : null,
      fat:                 fat      ? Number(fat)      : null,
      fiber:               fiber    ? Number(fiber)    : null,
      servingSize:         servingSize ? Number(servingSize) : 1,
      servingUnit:         servingUnit  || 'serving',
      mealType:            mealType     || 'snack',
      source:              source       || 'manual',
      originalDescription: originalDescription || null,
      notes:               notes        || null,
      date:                toStoredDate(date),
    });

    await foodLog.save();

    return res.status(201).json({
      success: true,
      message: 'Food logged successfully.',
      data:    foodLog,
    });

  } catch (error) {
    console.error('Add food log error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(', ') });
    }
    return res.status(500).json({ success: false, message: 'Failed to add food log.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get today's food logs
// @route   GET /api/food/today
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getTodayFoodLogs = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const foodLogs = await FoodLog.find({
      userId: req.user.id,
      date:   { $gte: startOfDay, $lte: endOfDay },
    }).sort({ date: -1 });

    const totalCalories = foodLogs.reduce((sum, log) => sum + log.calories,        0);
    const totalProtein  = foodLogs.reduce((sum, log) => sum + (log.protein || 0),  0);
    const totalCarbs    = foodLogs.reduce((sum, log) => sum + (log.carbs   || 0),  0);
    const totalFat      = foodLogs.reduce((sum, log) => sum + (log.fat     || 0),  0);

    return res.json({
      success: true,
      data:    foodLogs,
      totals:  { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat },
      count:   foodLogs.length,
    });

  } catch (error) {
    console.error('Get today food logs error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get food logs.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get food logs by date
// @route   GET /api/food/date/:date
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getFoodLogsByDate = async (req, res) => {
  try {
    const { date } = req.params;

    const startDate = parseLocalDate(date);
    if (!startDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    startDate.setHours(0, 0, 0, 0);

    const endDate = parseLocalDate(date);
    if (!endDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    endDate.setHours(23, 59, 59, 999);

    const foodLogs = await FoodLog.find({
      userId: req.user.id,
      date:   { $gte: startDate, $lte: endDate },
    }).sort({ date: -1 });

    const groupedByMeal = {
      breakfast: foodLogs.filter(log => log.mealType === 'breakfast'),
      lunch:     foodLogs.filter(log => log.mealType === 'lunch'),
      snack:     foodLogs.filter(log => log.mealType === 'snack'),
      dinner:    foodLogs.filter(log => log.mealType === 'dinner'),
    };

    const totalCalories = foodLogs.reduce((sum, log) => sum + log.calories,        0);
    const totalProtein  = foodLogs.reduce((sum, log) => sum + (log.protein || 0),  0);
    const totalCarbs    = foodLogs.reduce((sum, log) => sum + (log.carbs   || 0),  0);
    const totalFat      = foodLogs.reduce((sum, log) => sum + (log.fat     || 0),  0);

    return res.json({
      success:      true,
      data:         foodLogs,
      groupedByMeal,
      totals:       { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat },
      count:        foodLogs.length,
      date:         startDate,
    });

  } catch (error) {
    console.error('Get food logs by date error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get food logs.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get food logs for date range
// @route   GET /api/food/range?start=YYYY-MM-DD&end=YYYY-MM-DD
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getFoodLogsByRange = async (req, res) => {
  try {
    const { start, end } = req.query;

    const startDate = parseLocalDate(start);
    if (!startDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    startDate.setHours(0, 0, 0, 0);

    const endDate = parseLocalDate(end);
    if (!endDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    endDate.setHours(23, 59, 59, 999);

    const foodLogs = await FoodLog.find({
      userId: req.user.id,
      date:   { $gte: startDate, $lte: endDate },
    }).sort({ date: -1 });

    const groupedByDate = {};
    foodLogs.forEach(log => {
      const dateKey = toDateKey(log.date);
      if (!groupedByDate[dateKey]) groupedByDate[dateKey] = [];
      groupedByDate[dateKey].push(log);
    });

    const dailyTotals = {};
    Object.keys(groupedByDate).forEach(d => {
      const logs = groupedByDate[d];
      dailyTotals[d] = {
        calories: logs.reduce((sum, log) => sum + log.calories,        0),
        protein:  logs.reduce((sum, log) => sum + (log.protein || 0),  0),
        carbs:    logs.reduce((sum, log) => sum + (log.carbs   || 0),  0),
        fat:      logs.reduce((sum, log) => sum + (log.fat     || 0),  0),
        count:    logs.length,
      };
    });

    return res.json({
      success:      true,
      data:         foodLogs,
      groupedByDate,
      dailyTotals,
      totalCount:   foodLogs.length,
    });

  } catch (error) {
    console.error('Get food logs by range error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get food logs.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Update food log entry
// @route   PUT /api/food/:id
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const updateFoodLog = async (req, res) => {
  try {
    const { id }    = req.params;
    const updates   = req.body;

    const foodLog = await FoodLog.findOne({ _id: id, userId: req.user.id });
    if (!foodLog) {
      return res.status(404).json({ success: false, message: 'Food log not found.' });
    }

    const allowedUpdates = [
      'foodName', 'calories', 'protein', 'carbs', 'fat',
      'fiber', 'servingSize', 'servingUnit', 'mealType', 'notes', 'date',
    ];
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) foodLog[field] = updates[field];
    });

    await foodLog.save();

    return res.json({ success: true, message: 'Food log updated successfully.', data: foodLog });

  } catch (error) {
    console.error('Update food log error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(', ') });
    }
    return res.status(500).json({ success: false, message: 'Failed to update food log.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete food log entry
// @route   DELETE /api/food/:id
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const deleteFoodLog = async (req, res) => {
  try {
    const { id } = req.params;

    const foodLog = await FoodLog.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!foodLog) {
      return res.status(404).json({ success: false, message: 'Food log not found.' });
    }

    return res.json({ success: true, message: 'Food log deleted successfully.' });

  } catch (error) {
    console.error('Delete food log error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete food log.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get weekly summary
// @route   GET /api/food/weekly-summary
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getWeeklySummary = async (req, res) => {
  try {
    const today = new Date();

    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
    endOfWeek.setHours(23, 59, 59, 999);

    const foodLogs = await FoodLog.find({
      userId: req.user.id,
      date:   { $gte: startOfWeek, $lte: endOfWeek },
    }).sort({ date: 1 });

    const days       = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weeklyData = days.map(day => ({ day, calories: 0, count: 0 }));

    foodLogs.forEach(log => {
      const dayIndex = new Date(log.date).getDay();
      weeklyData[dayIndex].calories += log.calories;
      weeklyData[dayIndex].count    += 1;
    });

    const totalWeekCalories = weeklyData.reduce((sum, day) => sum + day.calories, 0);
    const avgDailyCalories  = Math.round(totalWeekCalories / 7);

    return res.json({
      success:     true,
      weeklyData,
      summary:     { totalWeekCalories, avgDailyCalories, totalMeals: foodLogs.length },
    });

  } catch (error) {
    console.error('Get weekly summary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get weekly summary.' });
  }
};

module.exports = {
  analyzeFood,
  addFoodLog,
  getTodayFoodLogs,
  getFoodLogsByDate,
  getFoodLogsByRange,
  updateFoodLog,
  deleteFoodLog,
  getWeeklySummary,
};