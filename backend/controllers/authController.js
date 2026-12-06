const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const logActivity = require('../utils/logger');
const { generateSecret, generateURI, verify } = require('otplib'); // <-- NEW IMPORT
const qrcode = require('qrcode');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' }); 
};

// 1. Register User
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

// 2. Login User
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

// 3. Update Profile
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

// 4. Generate TOTP Secret & QR Code (For Profile Setup)
const generateTotp = async (req, res) => {
  try {
    console.log("TOTP Generation Request for User ID:", req.user._id);

    const user = await User.findById(req.user._id);
    if (!user) {
      console.error("TOTP Error: User not found");
      return res.status(404).json({ message: 'User not found' });
    }

    // Use the new API function
    const secret = generateSecret();
    
    user.totpSecret = secret;
    await user.save();
    console.log("TOTP Secret successfully saved to DB");

    // Use the new API function to create the otpauth URL
    const otpauth = generateURI({
      issuer: 'KrishiBondhu AI',
      label: user.email,
      secret: secret,
    });

    const qrCodeUrl = await qrcode.toDataURL(otpauth);
    console.log("QR Code generated successfully");

    res.status(200).json({ success: true, qrCodeUrl, secret });
  } catch (error) {
    console.error("TOTP Generation Error Details:", error); 
    res.status(500).json({ message: 'Failed to generate TOTP', error: error.message });
  }
};

// 5. Verify TOTP Code and Reset Password
const resetPasswordWithTotp = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;
    console.log("Password Reset Request for:", email);

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.totpSecret) {
      console.error("Reset Error: User not found or TOTP not set up");
      return res.status(400).json({ message: 'User not found or Authenticator not set up.' });
    }

    // Use the new API async function to verify the token
    const isValid = await verify({ 
      secret: user.totpSecret, 
      token: token 
    });

    if (!isValid) {
      console.error("Reset Error: Invalid TOTP Code");
      return res.status(400).json({ message: 'Invalid or expired Authenticator code.' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    await user.save();
    
    console.log("Password reset successful for:", email);
    res.status(200).json({ success: true, message: 'Password reset successful!' });
  } catch (error) {
    console.error("Password Reset Error Details:", error);
    res.status(500).json({ message: 'Reset failed' });
  }
};

module.exports = { 
  registerUser, 
  loginUser, 
  updateUserProfile,
  generateTotp, 
  resetPasswordWithTotp 
};