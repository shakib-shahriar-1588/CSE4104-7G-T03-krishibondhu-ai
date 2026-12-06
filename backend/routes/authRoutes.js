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

router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);
router.put('/profile', protect, updateUserProfile);

// New TOTP Routes
router.post('/generate-totp', protect, generateTotp);
router.post('/reset-password-totp', resetPasswordWithTotp);

module.exports = router;