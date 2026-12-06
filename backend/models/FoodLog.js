const mongoose = require('mongoose');

const FoodLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Essential fields
  foodName: {
    type: String,
    required: [true, 'Please add food name'],
    trim: true
  },
  calories: {
    type: Number,
    required: [true, 'Please add calories'],
    min: [0, 'Calories cannot be negative']
  },
  
  // Optional nutrition fields
  protein: {
    type: Number,
    default: null
  },
  carbs: {
    type: Number,
    default: null
  },
  fat: {
    type: Number,
    default: null
  },
  fiber: {
    type: Number,
    default: null
  },
  
  // Serving info
  servingSize: {
    type: Number,
    default: 1
  },
  servingUnit: {
    type: String,
    default: 'serving'
  },
  
  // Meal type
  mealType: {
    type: String,
    enum: ['breakfast', 'lunch', 'snack', 'dinner'],
    default: 'snack'
  },
  
  // Source tracking
  source: {
    type: String,
    enum: ['ai', 'manual'],
    default: 'manual'
  },
  
  // Original description (if from AI)
  originalDescription: {
    type: String,
    trim: true
  },
  
  // Optional notes
  notes: {
    type: String,
    trim: true,
    maxlength: [200, 'Notes cannot exceed 200 characters']
  },
  
  // Date when food was eaten
  date: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
FoodLogSchema.index({ userId: 1, date: -1 });
FoodLogSchema.index({ userId: 1, mealType: 1 });

module.exports = mongoose.model('FoodLog', FoodLogSchema);