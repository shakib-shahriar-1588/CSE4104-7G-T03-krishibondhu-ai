const express = require('express');
const router = express.Router();
const { 
  registerUser, 
  loginUser, 
  requestOtp, 
  verifyOtpAndReset, 
  updateUserProfile 
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { loginLimiter, forgotPasswordLimiter } = require('../middleware/rateLimiter');

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);

// OTP Reset Routes
router.post('/request-otp', forgotPasswordLimiter, requestOtp);
router.post('/verify-otp', verifyOtpAndReset);

// Protected Routes
router.put('/profile', protect, updateUserProfile);

module.exports = router;