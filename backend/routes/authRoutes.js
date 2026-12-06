const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  register,
  login,
  getMe,
  updateProfile,
  addHealthNote,
  changePassword,
  deleteAccount
} = require('../controllers/authController');

// Public routes (no authentication needed)
router.post('/register', register);
router.post('/login', login);

// Private routes (authentication required)
router.get('/me', auth, getMe);
router.put('/profile', auth, updateProfile);
router.post('/health-note', auth, addHealthNote);
router.put('/password', auth, changePassword);
router.delete('/account', auth, deleteAccount);

module.exports = router;