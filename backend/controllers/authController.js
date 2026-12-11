const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const logActivity = require('../utils/logger');
const { generateSecret, generateURI, verify } = require('otplib');
const qrcode = require('qrcode');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

// Multer setup for profile picture uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images are allowed'), false);
  }
});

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
      profile_picture: user.profile_picture,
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
        profile_picture: user.profile_picture,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Login failed' });
  }
};

// 3. Update Profile (text fields)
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
        upazila: updatedUser.upazila, profile_picture: updatedUser.profile_picture,
        token: generateToken(updatedUser._id)
      });
    }
  } catch (error) {
    res.status(500).json({ message: 'Profile update failed' });
  }
};

// 4. Upload Profile Picture
const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
    
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const uploadFromBuffer = () => {
      return new Promise((resolve, reject) => {
        const cld_upload_stream = cloudinary.uploader.upload_stream(
          { 
            folder: 'krishibondhu_profiles',
            transformation: [{ width: 300, height: 300, crop: 'fill' }]
          },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        streamifier.createReadStream(req.file.buffer).pipe(cld_upload_stream);
      });
    };
    
    const result = await uploadFromBuffer();
    user.profile_picture = result.secure_url;
    await user.save();
    
    res.status(200).json({ 
      _id: user._id, full_name: user.full_name, email: user.email,
      role: user.role, phone: user.phone, district: user.district,
      upazila: user.upazila, profile_picture: user.profile_picture,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('Profile picture error:', error);
    res.status(500).json({ message: 'Failed to upload image' });
  }
};

// 5. Generate TOTP Secret & QR Code
const generateTotp = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const secret = generateSecret();
    user.totpSecret = secret;
    await user.save();

    const otpauth = generateURI({ issuer: 'KrishiBondhu AI', label: user.email, secret: secret });
    const qrCodeUrl = await qrcode.toDataURL(otpauth);

    res.status(200).json({ success: true, qrCodeUrl, secret });
  } catch (error) {
    console.error("TOTP Generation Error Details:", error);
    res.status(500).json({ message: 'Failed to generate TOTP', error: error.message });
  }
};

// 6. Verify TOTP Code and Reset Password
const resetPasswordWithTotp = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.totpSecret) {
      return res.status(400).json({ message: 'User not found or Authenticator not set up.' });
    }

    const isValid = await verify({ secret: user.totpSecret, token: token });
    if (!isValid) return res.status(400).json({ message: 'Invalid or expired Authenticator code.' });

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successful!' });
  } catch (error) {
    res.status(500).json({ message: 'Reset failed' });
  }
};

module.exports = { 
  registerUser, loginUser, updateUserProfile, uploadProfilePicture, 
  generateTotp, resetPasswordWithTotp, upload 
};