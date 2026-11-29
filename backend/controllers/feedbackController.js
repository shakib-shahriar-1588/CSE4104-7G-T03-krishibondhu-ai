const Feedback = require('../models/Feedback');
const logActivity = require('../utils/logger'); // NEW

const submitFeedback = async (req, res) => {
  try {
    const { message_id, rating, is_flagged, comment } = req.body;

    const feedback = await Feedback.create({
      message_id,
      user_id: req.user._id,
      rating,
      is_flagged,
      comment
    });

    // LOG IF IT WAS FLAGGED
    if (is_flagged) {
      await logActivity(req.user._id, 'AI_CHAT_FLAGGED', 'ChatMessage', message_id, req);
    }

    res.status(201).json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Failed to save feedback' });
  }
};

module.exports = { submitFeedback };