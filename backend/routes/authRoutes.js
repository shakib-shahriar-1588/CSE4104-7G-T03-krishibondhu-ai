const express = require('express');
const router = express.Router();
const { 
  registerUser, 
  loginUser, 
  updateUserProfile,
  generateTotp,
  resetPasswordWithTotp 
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { loginLimiter } = require('../middleware/rateLimiter');

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);

// Protected Routes
router.put('/profile', protect, updateUserProfile);

// TOTP Password Reset Routes
router.post('/generate-totp', protect, generateTotp);
router.post('/reset-password-totp', resetPasswordWithTotp);

module.exports = router;