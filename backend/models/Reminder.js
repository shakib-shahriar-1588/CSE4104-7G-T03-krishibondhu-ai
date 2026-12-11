const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  due_datetime: { type: Date, required: true },
  status: { type: String, enum: ['PENDING', 'COMPLETED'], default: 'PENDING' },
  created_at: { type: Date, default: Date.now }
});

// Index for fast loading of a user's reminders sorted by date
reminderSchema.index({ user_id: 1, due_datetime: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);