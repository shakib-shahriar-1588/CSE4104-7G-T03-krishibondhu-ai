const express = require('express');
const router = express.Router();
const { registerUser, loginUser, updateUserProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { loginLimiter } = require('../middleware/rateLimiter');

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);

// Protected Routes
router.put('/profile', protect, updateUserProfile);

module.exports = router;