const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');
const logActivity = require('../utils/logger');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' }); 
};

// Register User
const registerUser = async (req, res) => {
  try {
    const email = req.body.email.toLowerCase().trim();
    const { password, full_name } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    
    const user = await User.create({ full_name, email, password_hash, role: 'FARMER' });
    await logActivity(user._id, 'USER_REGISTERED', 'User', user._id, req);

    res.status(201).json({
      _id: user.id, full_name: user.full_name, email: user.email, role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed' });
  }
};

// Login User
const loginUser = async (req, res) => {
  try {
    const email = req.body.email.toLowerCase().trim();
    const { password } = req.body;

    const user = await User.findOne({ email });
    
    if (user && user.account_status === 'SUSPENDED') {
      return res.status(403).json({ message: 'Account suspended. Contact support.' });
    }

    if (user && (await bcrypt.compare(password, user.password_hash))) {
      user.last_login = Date.now();
      await user.save();
      await logActivity(user._id, 'LOGIN_SUCCESS', 'User', user._id, req);

      res.json({
        _id: user.id, full_name: user.full_name, email: user.email, role: user.role,
        phone: user.phone, district: user.district, upazila: user.upazila,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Login failed' });
  }
};

// 1. Request OTP for Password Reset
const requestOtp = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase().trim() });
    
    // Security: Don't reveal if user exists or not
    if (!user) {
      return res.status(200).json({ success: true, message: 'If that email exists, an OTP was sent.' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    user.resetOtp = hashedOtp;
    user.resetOtpExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    const message = `Your KrishiBondhu AI password reset code is: ${otp}\n\nThis code will expire in 10 minutes.`;

    try {
      await sendEmail({ email: user.email, subject: 'Password Reset OTP', message });
      res.status(200).json({ success: true, message: 'OTP sent to email.' });
    } catch (error) {
      user.resetOtp = undefined;
      user.resetOtpExpire = undefined;
      await user.save();
      return res.status(500).json({ message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Process failed' });
  }
};

// 2. Verify OTP and Reset Password
const verifyOtpAndReset = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetOtp: hashedOtp,
      resetOtpExpire: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired OTP' });

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    
    user.resetOtp = undefined;
    user.resetOtpExpire = undefined;
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successful' });
  } catch (error) {
    res.status(500).json({ message: 'Reset failed' });
  }
};

// Update Profile
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.full_name = req.body.full_name || user.full_name;
      user.phone = req.body.phone || user.phone;
      user.district = req.body.district || user.district;
      user.upazila = req.body.upazila || user.upazila;

      const updatedUser = await user.save();
      res.json({
        _id: updatedUser._id, full_name: updatedUser.full_name, email: updatedUser.email,
        role: updatedUser.role, phone: updatedUser.phone, district: updatedUser.district,
        upazila: updatedUser.upazila, token: generateToken(updatedUser._id)
      });
    }
  } catch (error) {
    res.status(500).json({ message: 'Profile update failed' });
  }
};

module.exports = { 
  registerUser, loginUser, requestOtp, verifyOtpAndReset, updateUserProfile 
};