const FoodLog = require('../models/FoodLog');
const WeightLog = require('../models/WeightLog');
const User = require('../models/User');
const { dateKey: toDateKey } = require('../utils/dateUtils');

// @desc    Get dashboard stats (today's summary, weekly progress, etc.)
// @route   GET /api/dashboard/stats
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get today's date range
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);
    
    // Get start of week (Monday)
    const startOfWeek = new Date(today);
    const dayOfWeek = today.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(today.getDate() - daysToMonday);
    startOfWeek.setHours(0, 0, 0, 0);
    
    // Get start of month (30 days ago)
    const startOfMonth = new Date(today);
    startOfMonth.setDate(today.getDate() - 30);
    startOfMonth.setHours(0, 0, 0, 0);

    // ========== TODAY'S STATS ==========
    const todayFoodLogs = await FoodLog.find({
      userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    });

    const todayCalories = todayFoodLogs.reduce((sum, log) => sum + log.calories, 0);
    const todayProtein = todayFoodLogs.reduce((sum, log) => sum + (log.protein || 0), 0);
    const todayCarbs = todayFoodLogs.reduce((sum, log) => sum + (log.carbs || 0), 0);
    const todayFat = todayFoodLogs.reduce((sum, log) => sum + (log.fat || 0), 0);
    
    // Today's weight (latest entry)
    const todayWeight = await WeightLog.findOne({
      userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ date: -1 });

    // ========== WEEKLY STATS ==========
    const weeklyFoodLogs = await FoodLog.find({
      userId,
      date: { $gte: startOfWeek }
    }).sort({ date: 1 });

    const weeklyCalories = weeklyFoodLogs.reduce((sum, log) => sum + log.calories, 0);
    const avgDailyCalories = weeklyFoodLogs.length > 0 
      ? Math.round(weeklyCalories / 7) 
      : 0;

    // Group weekly calories by day
    const weeklyData = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      const dayStart = new Date(day);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);
      
      const dayLogs = await FoodLog.find({
        userId,
        date: { $gte: dayStart, $lte: dayEnd }
      });
      
      const dayCalories = dayLogs.reduce((sum, log) => sum + log.calories, 0);
      
      weeklyData.push({
        day: day.toLocaleDateString('en-US', { weekday: 'short' }),
        date: toDateKey(day),
        calories: dayCalories,
        mealsCount: dayLogs.length
      });
    }

    // ========== MONTHLY STATS ==========
    const monthlyFoodLogs = await FoodLog.find({
      userId,
      date: { $gte: startOfMonth }
    }).sort({ date: 1 });

    const monthlyCalories = monthlyFoodLogs.reduce((sum, log) => sum + log.calories, 0);
    const avgMonthlyCalories = monthlyFoodLogs.length > 0 
      ? Math.round(monthlyCalories / monthlyFoodLogs.length) 
      : 0;

    // ========== WEIGHT PROGRESS ==========
    const weightHistory = await WeightLog.find({
      userId,
      date: { $gte: startOfMonth }
    }).sort({ date: 1 });

    const weightLabels = weightHistory.map(log => 
      new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    );
    const weightValues = weightHistory.map(log => log.weight);

    // Weight change stats
    const firstWeight = weightHistory[0]?.weight || null;
    const latestWeight = weightHistory[weightHistory.length - 1]?.weight || null;
    const weightChange = firstWeight && latestWeight 
      ? (latestWeight - firstWeight).toFixed(1) 
      : null;
    const weightChangePercent = firstWeight && latestWeight && firstWeight > 0
      ? ((Math.abs(latestWeight - firstWeight) / firstWeight) * 100).toFixed(1)
      : null;

    // ========== USER PROFILE ==========
    const user = await User.findById(userId).select('-password');

    // ========== GOAL PROGRESS ==========
    let goalProgress = 0;
    let goalMessage = "";
    
    if (user.goal === 'lose' && user.goalWeight && latestWeight) {
      const totalToLose = user.weight - user.goalWeight;
      const lostSoFar = user.weight - latestWeight;
      goalProgress = totalToLose > 0 ? Math.min(100, Math.max(0, (lostSoFar / totalToLose) * 100)) : 100;
      goalMessage = `${Math.abs(lostSoFar).toFixed(1)} kg lost, ${Math.abs(latestWeight - user.goalWeight).toFixed(1)} kg to go`;
    } else if (user.goal === 'gain' && user.goalWeight && latestWeight) {
      const totalToGain = user.goalWeight - user.weight;
      const gainedSoFar = latestWeight - user.weight;
      goalProgress = totalToGain > 0 ? Math.min(100, Math.max(0, (gainedSoFar / totalToGain) * 100)) : 100;
      goalMessage = `${gainedSoFar.toFixed(1)} kg gained, ${(user.goalWeight - latestWeight).toFixed(1)} kg to go`;
    } else {
      goalProgress = 50;
      goalMessage = "Keep tracking your weight to see progress";
    }

    // ========== STREAK CALCULATION ==========
    // Consecutive days (ending today, or yesterday if nothing is logged yet today)
    // with at least one food log. One query instead of up to 30.
    const streakSince = new Date(today);
    streakSince.setDate(today.getDate() - 31);
    streakSince.setHours(0, 0, 0, 0);
    const streakLogs = await FoodLog.find({ userId, date: { $gte: streakSince } }).select('date').lean();
    const loggedDays = new Set(streakLogs.map((l) => toDateKey(l.date)));

    let currentStreak = 0;
    const cursor = new Date(today);
    cursor.setHours(12, 0, 0, 0);
    if (!loggedDays.has(toDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (currentStreak < 30 && loggedDays.has(toDateKey(cursor))) {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // ========== AI CONFIDENCE SCORE ==========
    // Calculate based on consistency
    const totalDaysWithLogs = monthlyFoodLogs.length;
    const aiConfidence = totalDaysWithLogs > 0 
      ? Math.min(98, 70 + Math.floor((totalDaysWithLogs / 30) * 28))
      : 65;

    // ========== RESPONSE ==========
    res.json({
      success: true,
      data: {
        // Today's summary
        today: {
          calories: todayCalories,
          protein: todayProtein,
          carbs: todayCarbs,
          fat: todayFat,
          mealsCount: todayFoodLogs.length,
          weight: todayWeight?.weight || null,
          dailyGoal: 2000,
          remaining: Math.max(0, 2000 - todayCalories),
          percentage: Math.min(100, Math.round((todayCalories / 2000) * 100))
        },
        
        // Weekly summary
        weekly: {
          totalCalories: weeklyCalories,
          avgDailyCalories: avgDailyCalories,
          data: weeklyData,
          mealsCount: weeklyFoodLogs.length
        },
        
        // Monthly summary
        monthly: {
          totalCalories: monthlyCalories,
          avgDailyCalories: avgMonthlyCalories,
          mealsCount: monthlyFoodLogs.length,
          trackingDays: monthlyFoodLogs.length
        },
        
        // Weight progress
        weight: {
          current: latestWeight || user.weight,
          start: firstWeight || user.weight,
          change: weightChange,
          changePercent: weightChangePercent,
          history: {
            labels: weightLabels,
            values: weightValues
          }
        },
        
        // User info
        user: {
          name: user.name,
          height: user.height,
          weight: user.weight,
          goal: user.goal,
          goalWeight: user.goalWeight,
          healthNotes: user.healthNotes
        },
        
        // Goal progress
        goal: {
          progress: Math.round(goalProgress),
          message: goalMessage,
          target: user.goalWeight,
          current: latestWeight || user.weight
        },
        
        // Streak & engagement
        streak: {
          current: currentStreak,
          best: currentStreak, // Would need separate query for best streak
          message: currentStreak > 0 ? `${currentStreak} day streak! 🔥` : "Log today to start a streak!"
        },
        
        // AI Insights
        ai: {
          confidence: aiConfidence,
          message: aiConfidence > 85 
            ? "Excellent consistency! Keep it up! 💪" 
            : aiConfidence > 70 
            ? "Good progress! Try to log daily for better insights 📊"
            : "Start logging your meals to get personalized AI recommendations 🤖"
        },
        
        // Recent activity
        recentMeals: todayFoodLogs.slice(0, 5).map(log => ({
          id: log._id,
          name: log.foodName,
          calories: log.calories,
          mealType: log.mealType,
          time: log.date
        }))
      }
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats'
    });
  }
};

// @desc    Get quick stats for dashboard cards
// @route   GET /api/dashboard/quick-stats
// @access  Private
const getQuickStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    // Today's calories
    const todayLogs = await FoodLog.find({
      userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    });
    const todayCalories = todayLogs.reduce((sum, log) => sum + log.calories, 0);
    
    // Latest weight
    const latestWeight = await WeightLog.findOne({ userId }).sort({ date: -1 });
    
    // Weekly progress
    const startOfWeek = new Date(today);
    const dayOfWeek = today.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(today.getDate() - daysToMonday);
    startOfWeek.setHours(0, 0, 0, 0);
    
    const weeklyLogs = await FoodLog.find({
      userId,
      date: { $gte: startOfWeek }
    });
    const weeklyCalories = weeklyLogs.reduce((sum, log) => sum + log.calories, 0);
    const avgDailyCalories = weeklyLogs.length > 0 ? Math.round(weeklyCalories / 7) : 0;
    
    // User goal
    const user = await User.findById(userId).select('goal goalWeight weight');
    
    res.json({
      success: true,
      data: {
        todayCalories,
        todayGoal: 2000,
        todayRemaining: Math.max(0, 2000 - todayCalories),
        todayPercentage: Math.min(100, Math.round((todayCalories / 2000) * 100)),
        currentWeight: latestWeight?.weight || user.weight,
        weightChange: null,
        weeklyAvgCalories: avgDailyCalories,
        goal: user.goal,
        goalWeight: user.goalWeight
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quick stats'
    });
  }
};

// @desc    Get recent activity
// @route   GET /api/dashboard/recent-activity
// @access  Private
const getRecentActivity = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;
    
    const recentFoodLogs = await FoodLog.find({ userId })
      .sort({ date: -1 })
      .limit(limit);
    
    const recentWeightLogs = await WeightLog.find({ userId })
      .sort({ date: -1 })
      .limit(5);
    
    // Combine and sort activities
    const activities = [];
    
    recentFoodLogs.forEach(log => {
      activities.push({
        type: 'food',
        id: log._id,
        title: `Logged ${log.foodName}`,
        description: `${log.calories} calories • ${log.mealType}`,
        date: log.date,
        calories: log.calories
      });
    });
    
    recentWeightLogs.forEach(log => {
      activities.push({
        type: 'weight',
        id: log._id,
        title: `Recorded weight`,
        description: `${log.weight} kg`,
        date: log.date,
        weight: log.weight
      });
    });
    
    // Sort by date
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json({
      success: true,
      data: activities.slice(0, limit)
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent activity'
    });
  }
};

module.exports = {
  getDashboardStats,
  getQuickStats,
  getRecentActivity
};