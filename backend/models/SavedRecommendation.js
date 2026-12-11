const mongoose = require('mongoose');

const savedRecommendationSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  created_at: { type: Date, default: Date.now }
});

// Index for fast loading of a user's saved advice
savedRecommendationSchema.index({ user_id: 1, created_at: -1 });

module.exports = mongoose.model('SavedRecommendation', savedRecommendationSchema);