const User = require('../models/User');
const Feedback = require('../models/Feedback');
const ActivityLog = require('../models/ActivityLog'); // NEW
const logActivity = require('../utils/logger'); // NEW

const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password_hash').sort({ created_at: -1 });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.account_status = user.account_status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    await user.save();
    
    // LOG THE ACTION
    const action = user.account_status === 'ACTIVE' ? 'USER_ACTIVATED' : 'USER_SUSPENDED';
    await logActivity(req.user._id, action, 'User', user._id, req);

    res.status(200).json({ message: 'Status updated', status: user.account_status });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update status' });
  }
};

const getFlaggedFeedback = async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ is_flagged: true })
      .populate('message_id')
      .populate('user_id', 'full_name email')
      .sort({ created_at: -1 });
    res.status(200).json(feedbacks);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch flagged feedback' });
  }
};

const reviewFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });

    feedback.review_status = 'REVIEWED';
    feedback.advisor_note = req.body.advisor_note;
    await feedback.save();

    // LOG THE REVIEW
    await logActivity(req.user._id, 'AI_RESPONSE_REVIEWED', 'Feedback', feedback._id, req);

    res.status(200).json({ message: 'Feedback reviewed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to review feedback' });
  }
};

// NEW: Fetch all activity logs
const getActivityLogs = async (req, res) => {
  try {
    const logs = await ActivityLog.find({})
      .populate('user_id', 'full_name email role')
      .sort({ timestamp: -1 })
      .limit(100); // Show latest 100 logs
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch logs' });
  }
};

module.exports = { getUsers, toggleUserStatus, getFlaggedFeedback, reviewFeedback, getActivityLogs };