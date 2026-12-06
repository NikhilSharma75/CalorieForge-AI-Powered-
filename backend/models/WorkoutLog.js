const mongoose = require('mongoose');

const WorkoutLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Basic workout info
  workoutName: {
    type: String,
    required: [true, 'Please add workout name'],
    trim: true
  },
  
  // Duration and calories
  duration: {
    type: Number, // in minutes
    required: [true, 'Please add duration'],
    min: [1, 'Duration must be at least 1 minute']
  },
  caloriesBurned: {
    type: Number,
    default: 0,
    min: [0, 'Calories cannot be negative']
  },
  
  // Workout details
  exercises: [{
    name: { type: String, required: true },
    sets: { type: Number, default: 0 },
    reps: { type: Number, default: 0 },
    weight: { type: Number, default: 0 },
    duration: { type: Number, default: 0 } // in seconds for cardio
  }],
  
  // Metadata
  intensity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  workoutType: {
    type: String,
    enum: ['strength', 'cardio', 'hiit', 'yoga', 'flexibility', 'other'],
    default: 'strength'
  },
  completed: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  
  // Date
  date: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
WorkoutLogSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('WorkoutLog', WorkoutLogSchema);