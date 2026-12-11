const express = require('express');
const router = express.Router();
const { 
  registerUser, loginUser, updateUserProfile, uploadProfilePicture,
  generateTotp, resetPasswordWithTotp, upload
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { loginLimiter } = require('../middleware/rateLimiter');

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);

// Protected Routes
router.put('/profile', protect, updateUserProfile);
router.post('/profile-picture', protect, upload.single('profile_picture'), uploadProfilePicture);
router.post('/generate-totp', protect, generateTotp);
router.post('/reset-password-totp', resetPasswordWithTotp);

module.exports = router;