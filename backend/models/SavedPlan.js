///////
const mongoose = require('mongoose');

const SavedPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['workout', 'diet'],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  planData: {
    type: Object,
    required: true
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

SavedPlanSchema.index({ userId: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('SavedPlan', SavedPlanSchema);