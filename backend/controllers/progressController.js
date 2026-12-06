const FoodLog = require('../models/FoodLog');
const WeightLog = require('../models/WeightLog');
const { dateKey: toDateKey } = require('../utils/dateUtils');

// @desc    Get weight progress for chart
// @route   GET /api/progress/weight
// @access  Private
const getWeightProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    startDate.setHours(0, 0, 0, 0);

    const weightLogs = await WeightLog.find({
      userId,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    const labels = weightLogs.map(log => 
      new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    );
    const weights = weightLogs.map(log => log.weight);

    // Calculate trends
    let trend = 'stable';
    let trendMessage = '';
    
    if (weights.length >= 2) {
      const firstWeight = weights[0];
      const lastWeight = weights[weights.length - 1];
      const change = lastWeight - firstWeight;
      
      if (change < -0.5) trend = 'down';
      else if (change > 0.5) trend = 'up';
      
      trendMessage = change < 0 
        ? `You've lost ${Math.abs(change).toFixed(1)}kg over ${weights.length} entries! 🎉` 
        : change > 0 
        ? `You've gained ${change.toFixed(1)}kg over ${weights.length} entries`
        : `Your weight has been stable over ${weights.length} entries`;
    }

    res.json({
      success: true,
      data: {
        labels,
        weights,
        trend,
        trendMessage,
        totalEntries: weightLogs.length,
        startWeight: weightLogs[0]?.weight || null,
        currentWeight: weightLogs[weightLogs.length - 1]?.weight || null
      }
    });

  } catch (error) {
    console.error('Weight progress error:', error);
    res.status(500).json({ success: false, message: 'Failed to get weight progress' });
  }
};

// @desc    Get calorie progress for chart
// @route   GET /api/progress/calories
// @access  Private
const getCalorieProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    startDate.setHours(0, 0, 0, 0);

    const foodLogs = await FoodLog.find({
      userId,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    // Group by date
    const dailyMap = new Map();
    
    foodLogs.forEach(log => {
      const dateKey = toDateKey(log.date);
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { calories: 0, protein: 0, carbs: 0, fat: 0, date: log.date });
      }
      const day = dailyMap.get(dateKey);
      day.calories += log.calories;
      day.protein += log.protein || 0;
      day.carbs += log.carbs || 0;
      day.fat += log.fat || 0;
    });

    const dailyData = Array.from(dailyMap.values());
    
    // Calculate 7-day moving average
    const movingAverage = [];
    for (let i = 0; i < dailyData.length; i++) {
      const start = Math.max(0, i - 6);
      const slice = dailyData.slice(start, i + 1);
      const avg = slice.reduce((sum, d) => sum + d.calories, 0) / slice.length;
      movingAverage.push(Math.round(avg));
    }

    const labels = dailyData.map(d => 
      new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    );
    const calories = dailyData.map(d => d.calories);

    // Calculate totals
    const totalCalories = calories.reduce((sum, c) => sum + c, 0);
    const avgCalories = Math.round(totalCalories / calories.length) || 0;
    const targetCalories = 2000; // Can be fetched from user profile

    res.json({
      success: true,
      data: {
        labels,
        calories,
        movingAverage,
        avgCalories,
        targetCalories,
        totalEntries: foodLogs.length,
        daysTracked: dailyData.length
      }
    });

  } catch (error) {
    console.error('Calorie progress error:', error);
    res.status(500).json({ success: false, message: 'Failed to get calorie progress' });
  }
};

// @desc    Get macro distribution
// @route   GET /api/progress/macros
// @access  Private
const getMacroDistribution = async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 7 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    startDate.setHours(0, 0, 0, 0);

    const foodLogs = await FoodLog.find({
      userId,
      date: { $gte: startDate }
    });

    const totalProtein = foodLogs.reduce((sum, log) => sum + (log.protein || 0), 0);
    const totalCarbs = foodLogs.reduce((sum, log) => sum + (log.carbs || 0), 0);
    const totalFat = foodLogs.reduce((sum, log) => sum + (log.fat || 0), 0);
    const totalCalories = foodLogs.reduce((sum, log) => sum + log.calories, 0);

    const proteinCalories = totalProtein * 4;
    const carbsCalories = totalCarbs * 4;
    const fatCalories = totalFat * 9;

    const proteinPercent = totalCalories > 0 ? Math.round((proteinCalories / totalCalories) * 100) : 0;
    const carbsPercent = totalCalories > 0 ? Math.round((carbsCalories / totalCalories) * 100) : 0;
    const fatPercent = totalCalories > 0 ? Math.round((fatCalories / totalCalories) * 100) : 0;

    res.json({
      success: true,
      data: {
        protein: { grams: totalProtein, percent: proteinPercent },
        carbs: { grams: totalCarbs, percent: carbsPercent },
        fat: { grams: totalFat, percent: fatPercent },
        totalCalories,
        daysTracked: foodLogs.length
      }
    });

  } catch (error) {
    console.error('Macro distribution error:', error);
    res.status(500).json({ success: false, message: 'Failed to get macro distribution' });
  }
};

// @desc    Get workout progress
// @route   GET /api/progress/workouts
// @access  Private
const getWorkoutProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { weeks = 4 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (parseInt(weeks) * 7));
    startDate.setHours(0, 0, 0, 0);

    const WorkoutLog = require('../models/WorkoutLog');
    const workoutLogs = await WorkoutLog.find({
      userId,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    // Group by week
    const weeklyData = [];
    for (let i = 0; i < parseInt(weeks); i++) {
      const weekStart = new Date(startDate);
      weekStart.setDate(startDate.getDate() + (i * 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weekLogs = workoutLogs.filter(log => log.date >= weekStart && log.date < weekEnd);
      
      weeklyData.push({
        week: i + 1,
        label: `Week ${i + 1}`,
        workouts: weekLogs.length,
        duration: weekLogs.reduce((sum, w) => sum + w.duration, 0),
        calories: weekLogs.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0)
      });
    }

    res.json({
      success: true,
      data: weeklyData,
      totalWorkouts: workoutLogs.length,
      totalDuration: workoutLogs.reduce((sum, w) => sum + w.duration, 0),
      totalCalories: workoutLogs.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0)
    });

  } catch (error) {
    console.error('Workout progress error:', error);
    res.status(500).json({ success: false, message: 'Failed to get workout progress' });
  }
};

// @desc    Get all progress data in one request
// @route   GET /api/progress/all
// @access  Private
const getAllProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    startDate.setHours(0, 0, 0, 0);

    // Weight data
    const weightLogs = await WeightLog.find({
      userId,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    // Food data
    const foodLogs = await FoodLog.find({
      userId,
      date: { $gte: startDate }
    }).sort({ date: 1 });

    // Group food by date
    const dailyFoodMap = new Map();
    foodLogs.forEach(log => {
      const dateKey = toDateKey(log.date);
      if (!dailyFoodMap.has(dateKey)) {
        dailyFoodMap.set(dateKey, { calories: 0, protein: 0, carbs: 0, fat: 0 });
      }
      const day = dailyFoodMap.get(dateKey);
      day.calories += log.calories;
      day.protein += log.protein || 0;
      day.carbs += log.carbs || 0;
      day.fat += log.fat || 0;
    });

    const dailyFood = Array.from(dailyFoodMap.entries()).map(([date, data]) => ({
      date,
      ...data
    })).sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json({
      success: true,
      data: {
        weight: {
          labels: weightLogs.map(w => new Date(w.date).toLocaleDateString()),
          values: weightLogs.map(w => w.weight)
        },
        calories: {
          labels: dailyFood.map(d => d.date),
          values: dailyFood.map(d => d.calories)
        },
        macros: {
          protein: dailyFood.reduce((sum, d) => sum + d.protein, 0),
          carbs: dailyFood.reduce((sum, d) => sum + d.carbs, 0),
          fat: dailyFood.reduce((sum, d) => sum + d.fat, 0)
        }
      }
    });

  } catch (error) {
    console.error('Get all progress error:', error);
    res.status(500).json({ success: false, message: 'Failed to get progress data' });
  }
};

module.exports = {
  getWeightProgress,
  getCalorieProgress,
  getMacroDistribution,
  getWorkoutProgress,
  getAllProgress
};