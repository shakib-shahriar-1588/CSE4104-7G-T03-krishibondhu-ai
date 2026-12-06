const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const logActivity = require('../utils/logger');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' }); 
};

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

module.exports = { registerUser, loginUser, updateUserProfile };