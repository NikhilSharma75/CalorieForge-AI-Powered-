const WorkoutLog = require('../models/WorkoutLog');
const { dateKey: toDateKey, parseLocalDate, toStoredDate } = require('../utils/dateUtils');

// @desc    Add workout log entry
// @route   POST /api/workout/add
// @access  Private
const addWorkoutLog = async (req, res) => {
  try {
    const {
      workoutName,
      duration,
      caloriesBurned,
      exercises,
      intensity,
      workoutType,
      notes,
      date
    } = req.body;

    if (!workoutName || !duration) {
      return res.status(400).json({
        success: false,
        message: 'Workout name and duration are required'
      });
    }

    const workoutLog = new WorkoutLog({
      userId: req.user.id,
      workoutName,
      duration: Number(duration),
      caloriesBurned: caloriesBurned ? Number(caloriesBurned) : 0,
      exercises: exercises || [],
      intensity: intensity || 'medium',
      workoutType: workoutType || 'strength',
      notes: notes || null,
      date: toStoredDate(date)
    });

    await workoutLog.save();

    res.status(201).json({
      success: true,
      message: 'Workout logged successfully',
      data: workoutLog
    });

  } catch (error) {
    console.error('Add workout error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(', ') });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to add workout log'
    });
  }
};

// @desc    Get today's workout logs
// @route   GET /api/workout/today
// @access  Private
const getTodayWorkouts = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const workouts = await WorkoutLog.find({
      userId: req.user.id,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ date: -1 });

    const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0);
    const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);

    res.json({
      success: true,
      data: workouts,
      stats: {
        totalWorkouts: workouts.length,
        totalDuration,
        totalCalories
      }
    });

  } catch (error) {
    console.error('Get today workouts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get workouts'
    });
  }
};

// @desc    Get workout logs by date
// @route   GET /api/workout/date/:date
// @access  Private
const getWorkoutsByDate = async (req, res) => {
  try {
    const { date } = req.params;
    
    const startDate = parseLocalDate(date);
    if (!startDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = parseLocalDate(date);
    if (!endDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    endDate.setHours(23, 59, 59, 999);

    const workouts = await WorkoutLog.find({
      userId: req.user.id,
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: -1 });

    const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0);
    const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);

    res.json({
      success: true,
      data: workouts,
      stats: {
        totalWorkouts: workouts.length,
        totalDuration,
        totalCalories
      },
      date: startDate
    });

  } catch (error) {
    console.error('Get workouts by date error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get workouts'
    });
  }
};

// @desc    Get workout logs for date range
// @route   GET /api/workout/range?start=YYYY-MM-DD&end=YYYY-MM-DD
// @access  Private
const getWorkoutsByRange = async (req, res) => {
  try {
    const { start, end } = req.query;
    
    const startDate = parseLocalDate(start);
    if (!startDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = parseLocalDate(end);
    if (!endDate) return res.status(400).json({ success: false, message: 'Invalid date' });
    endDate.setHours(23, 59, 59, 999);

    const workouts = await WorkoutLog.find({
      userId: req.user.id,
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: -1 });

    // Group by date
    const groupedByDate = {};
    workouts.forEach(workout => {
      const dateKey = toDateKey(workout.date);
      if (!groupedByDate[dateKey]) {
        groupedByDate[dateKey] = [];
      }
      groupedByDate[dateKey].push(workout);
    });

    res.json({
      success: true,
      data: workouts,
      groupedByDate,
      totalCount: workouts.length
    });

  } catch (error) {
    console.error('Get workouts by range error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get workouts'
    });
  }
};

// @desc    Update workout log
// @route   PUT /api/workout/:id
// @access  Private
const updateWorkoutLog = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const workoutLog = await WorkoutLog.findOne({
      _id: id,
      userId: req.user.id
    });

    if (!workoutLog) {
      return res.status(404).json({
        success: false,
        message: 'Workout log not found'
      });
    }

    const allowedUpdates = ['workoutName', 'duration', 'caloriesBurned', 'exercises', 'intensity', 'workoutType', 'notes', 'date'];
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        workoutLog[field] = updates[field];
      }
    });

    await workoutLog.save();

    res.json({
      success: true,
      message: 'Workout updated successfully',
      data: workoutLog
    });

  } catch (error) {
    console.error('Update workout error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(', ') });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to update workout'
    });
  }
};

// @desc    Delete workout log
// @route   DELETE /api/workout/:id
// @access  Private
const deleteWorkoutLog = async (req, res) => {
  try {
    const { id } = req.params;

    const workoutLog = await WorkoutLog.findOneAndDelete({
      _id: id,
      userId: req.user.id
    });

    if (!workoutLog) {
      return res.status(404).json({
        success: false,
        message: 'Workout log not found'
      });
    }

    res.json({
      success: true,
      message: 'Workout deleted successfully'
    });

  } catch (error) {
    console.error('Delete workout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete workout'
    });
  }
};

// @desc    Get workout summary (weekly)
// @route   GET /api/workout/weekly-summary
// @access  Private
const getWeeklyWorkoutSummary = async (req, res) => {
  try {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
    endOfWeek.setHours(23, 59, 59, 999);

    const workouts = await WorkoutLog.find({
      userId: req.user.id,
      date: { $gte: startOfWeek, $lte: endOfWeek }
    }).sort({ date: 1 });

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weeklyData = days.map(day => ({ day, workouts: 0, duration: 0, calories: 0 }));

    workouts.forEach(workout => {
      const dayIndex = new Date(workout.date).getDay();
      weeklyData[dayIndex].workouts += 1;
      weeklyData[dayIndex].duration += workout.duration;
      weeklyData[dayIndex].calories += workout.caloriesBurned || 0;
    });

    const totalWorkouts = workouts.length;
    const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0);
    const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);
    const avgDuration = totalWorkouts > 0 ? Math.round(totalDuration / totalWorkouts) : 0;

    res.json({
      success: true,
      weeklyData,
      summary: {
        totalWorkouts,
        totalDuration,
        totalCalories,
        avgDuration,
        completedDays: weeklyData.filter(d => d.workouts > 0).length
      }
    });

  } catch (error) {
    console.error('Get weekly summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get weekly summary'
    });
  }
};

module.exports = {
  addWorkoutLog,
  getTodayWorkouts,
  getWorkoutsByDate,
  getWorkoutsByRange,
  updateWorkoutLog,
  deleteWorkoutLog,
  getWeeklyWorkoutSummary
};