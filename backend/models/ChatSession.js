const mongoose = require('mongoose');

const chatSessionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});

// Compound index for fast sorting by user and date
chatSessionSchema.index({ user_id: 1, updated_at: -1 });

module.exports = mongoose.model('ChatSession', chatSessionSchema);