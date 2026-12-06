const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const FoodLog = require('../models/FoodLog');
const WeightLog = require('../models/WeightLog');
const WorkoutLog = require('../models/WorkoutLog');
const SavedPlan = require('../models/SavedPlan');

const MIN_PASSWORD = 6;
const MAX_PASSWORD = 128; // bcrypt only uses the first 72 bytes; cap to avoid abuse
const GOALS = ['lose', 'maintain', 'gain'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIST_FIELDS = [
  'injuries', 'deficiencies', 'medicalConditions',
  'allergies', 'dietaryRestrictions', 'specificFitnessGoals',
];

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: '30d',
    algorithm: 'HS256',
  });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  height: user.height,
  weight: user.weight,
  goal: user.goal,
  goalWeight: user.goalWeight,
  healthNotes: user.healthNotes,
  injuries: user.injuries,
  deficiencies: user.deficiencies,
  medicalConditions: user.medicalConditions,
  allergies: user.allergies,
  dietaryRestrictions: user.dietaryRestrictions,
  specificFitnessGoals: user.specificFitnessGoals,
  createdAt: user.createdAt,
});

// Accepts an array or a comma-separated string; returns a cleaned string[]
const toStringList = (value) => {
  const arr = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return arr
    .filter((v) => typeof v === 'string')
    .map((v) => v.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 20);
};

const inRange = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;

// Validates the fields shared by register and updateProfile. `partial` skips absent fields.
// Returns { error } or { values }.
const validateProfile = (body, { partial }) => {
  const values = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('name')) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 80) {
      return { error: 'Please provide a valid name (max 80 characters)' };
    }
    values.name = body.name.trim();
  }
  if (!partial || has('height')) {
    const height = Number(body.height);
    if (!inRange(height, 50, 300)) return { error: 'Height must be between 50 and 300 cm' };
    values.height = height;
  }
  if (!partial || has('weight')) {
    const weight = Number(body.weight);
    if (!inRange(weight, 20, 500)) return { error: 'Weight must be between 20 and 500 kg' };
    values.weight = weight;
  }
  if (!partial || has('goal')) {
    if (!GOALS.includes(body.goal)) return { error: 'Goal must be one of: lose, maintain, gain' };
    values.goal = body.goal;
  }
  if (has('goalWeight')) {
    if (body.goalWeight === null || body.goalWeight === '') {
      values.goalWeight = null; // lets the user clear their goal weight
    } else {
      const gw = Number(body.goalWeight);
      if (!inRange(gw, 20, 500)) return { error: 'Goal weight must be between 20 and 500 kg' };
      values.goalWeight = gw;
    }
  }
  if (has('healthNotes')) {
    if (body.healthNotes !== null && typeof body.healthNotes !== 'string') {
      return { error: 'Health notes must be text' };
    }
    const notes = (body.healthNotes || '').trim();
    if (notes.length > 500) return { error: 'Health notes cannot exceed 500 characters' };
    values.healthNotes = notes || null;
  }
  for (const field of LIST_FIELDS) {
    if (has(field)) values[field] = toStringList(body[field]);
  }
  return { values };
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return fail(res, 400, 'Please provide a valid email address');
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
      return fail(res, 400, `Password must be at least ${MIN_PASSWORD} characters`);
    }
    if (password.length > MAX_PASSWORD) {
      return fail(res, 400, `Password must be at most ${MAX_PASSWORD} characters`);
    }

    const { error, values } = validateProfile(req.body, { partial: false });
    if (error) return fail(res, 400, error);

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      return fail(res, 400, 'User already exists with this email');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      ...values,
      email: normalizedEmail,
      password: hashedPassword,
    });

    res.status(201).json({ success: true, token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return fail(res, 400, 'User already exists with this email');
    console.error('Register error:', error);
    fail(res, 500, 'Server error. Please try again.');
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return fail(res, 400, 'Please provide email and password');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    const valid = user ? await bcrypt.compare(password, user.password) : false;
    if (!valid) return fail(res, 401, 'Invalid email or password');

    res.json({ success: true, token: signToken(user), user: publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    fail(res, 500, 'Server error. Please try again.');
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return fail(res, 404, 'User not found');
    res.json({ success: true, user });
  } catch (error) {
    console.error('Get profile error:', error);
    fail(res, 500, 'Server error');
  }
};

// @desc    Update user profile (including health notes)
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { error, values } = validateProfile(req.body, { partial: true });
    if (error) return fail(res, 400, error);

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: values },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return fail(res, 404, 'User not found');

    res.json({ success: true, user });
  } catch (error) {
    console.error('Update profile error:', error);
    fail(res, 500, 'Failed to update profile');
  }
};

// @desc    Add/Update health note
// @route   POST /api/auth/health-note
// @access  Private
const addHealthNote = async (req, res) => {
  try {
    const { error, values } = validateProfile({ healthNotes: req.body.note }, { partial: true });
    if (error) return fail(res, 400, error);

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { healthNotes: values.healthNotes ?? null } },
      { new: true }
    ).select('-password');
    if (!user) return fail(res, 404, 'User not found');

    res.json({ success: true, message: 'Health note updated', healthNotes: user.healthNotes });
  } catch (error) {
    console.error('Health note error:', error);
    fail(res, 500, 'Failed to update health note');
  }
};

// @desc    Change password (requires the current password)
// @route   PUT /api/auth/password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return fail(res, 400, 'Current password is required');
    }
    if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD) {
      return fail(res, 400, `New password must be at least ${MIN_PASSWORD} characters`);
    }
    if (newPassword.length > MAX_PASSWORD) {
      return fail(res, 400, `New password must be at most ${MAX_PASSWORD} characters`);
    }
    if (newPassword === currentPassword) {
      return fail(res, 400, 'New password must be different from the current password');
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) return fail(res, 404, 'User not found');

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return fail(res, 401, 'Current password is incorrect');
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    fail(res, 500, 'Failed to update password');
  }
};

// @desc    Permanently delete the account and all of the user's data
// @route   DELETE /api/auth/account
// @access  Private (requires the current password)
const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;
    if (typeof password !== 'string' || !password) {
      return fail(res, 400, 'Password is required to delete your account');
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) return fail(res, 404, 'User not found');
    if (!(await bcrypt.compare(password, user.password))) {
      return fail(res, 401, 'Password is incorrect');
    }

    await Promise.all([
      FoodLog.deleteMany({ userId: user._id }),
      WeightLog.deleteMany({ userId: user._id }),
      WorkoutLog.deleteMany({ userId: user._id }),
      SavedPlan.deleteMany({ userId: user._id }),
    ]);
    await User.deleteOne({ _id: user._id });

    res.json({ success: true, message: 'Account and all associated data deleted' });
  } catch (error) {
    console.error('Delete account error:', error);
    fail(res, 500, 'Failed to delete account');
  }
};

module.exports = {
  register, login, getMe, updateProfile, addHealthNote,
  changePassword, deleteAccount, validateProfile,
};
