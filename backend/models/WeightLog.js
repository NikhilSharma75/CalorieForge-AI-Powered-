const mongoose = require('mongoose');

const WeightLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  weight: {
    type: Number,
    required: [true, 'Please add weight'],
    min: [20, 'Weight must be at least 20kg'],
    max: [300, 'Weight cannot exceed 400kg']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [100, 'Notes cannot exceed 100 characters']
  },
  date: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
WeightLogSchema.index({ userId: 1, date: -1 });

// Ensure only one entry per day (optional - uncomment if needed)
// WeightLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('WeightLog', WeightLogSchema);