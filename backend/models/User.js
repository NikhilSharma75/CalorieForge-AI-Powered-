const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false
  },
  
  // Physical Metrics
  height: {
    type: Number,
    required: [true, 'Please add height in cm']
  },
  weight: {
    type: Number,
    required: [true, 'Please add weight in kg']
  },
  goal: {
    type: String,
    required: [true, 'Please select a goal'],
    enum: ['lose', 'maintain', 'gain'],
    default: 'maintain'
  },
  goalWeight: {
    type: Number,
    default: null
  },
  
  // 🆕 Health Notes - User can mention injuries, deficiencies, diseases
  healthNotes: {
    type: String,
    trim: true,
    maxlength: [500, 'Health notes cannot exceed 500 characters'],
    default: null
  },
  
  // 🆕 Specific injuries/conditions (structured for AI)
  injuries: [{
    type: String,
    trim: true
  }],
  
  // 🆕 Nutritional deficiencies
  deficiencies: [{
    type: String,
    trim: true
  }],
  
  // 🆕 Medical conditions
  medicalConditions: [{
    type: String,
    trim: true
  }],
  
  // 🆕 Allergies
  allergies: [{
    type: String,
    trim: true
  }],
  
  // 🆕 Dietary restrictions (beyond preference)
  dietaryRestrictions: [{
    type: String,
    trim: true
  }],
  
  // 🆕 Specific fitness goals (e.g., "build glutes", "fix posture")
  specificFitnessGoals: [{
    type: String,
    trim: true
  }],
  
  // 🆕 Medications affecting diet/workout
  medications: [{
    name: String,
    purpose: String
  }],
  
  // Existing fields
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', UserSchema);