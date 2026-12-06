const rateLimit = require('express-rate-limit');

// 1. Login Limiter (Increased for testing/demo)
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 100, // Allow up to 100 attempts (prevents demo lockouts)
  message: { message: 'Too many login attempts, please try again in 5 minutes.' },
  standardHeaders: true, 
  legacyHeaders: false, 
});

// 2. Forgot Password Limiter
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, 
  message: { message: 'Too many password reset requests, please try again later.' },
  standardHeaders: true, 
  legacyHeaders: false, 
});

// 3. AI & Scan Limiter
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: { message: 'AI usage limit reached. Please try again in an hour.' },
});

module.exports = { loginLimiter, forgotPasswordLimiter, aiLimiter };