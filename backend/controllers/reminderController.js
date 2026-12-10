const Reminder = require('../models/Reminder');

// Get all reminders for logged-in user
const getReminders = async (req, res) => {
  try {
    const reminders = await Reminder.find({ user_id: req.user._id }).sort({ due_datetime: 1 });
    res.status(200).json(reminders);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch reminders' });
  }
};

// Create a new reminder
const createReminder = async (req, res) => {
  try {
    const { title, due_datetime } = req.body;
    const reminder = await Reminder.create({
      user_id: req.user._id,
      title,
      due_datetime
    });
    res.status(201).json(reminder);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create reminder' });
  }
};

// Delete a reminder
const deleteReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
    
    // Check ownership
    if (reminder.user_id.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await reminder.deleteOne();
    res.status(200).json({ message: 'Reminder deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete reminder' });
  }
};

// Toggle reminder status (Optional but good for UX)
const toggleReminderStatus = async (req, res) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
    
    if (reminder.user_id.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    reminder.status = reminder.status === 'PENDING' ? 'COMPLETED' : 'PENDING';
    await reminder.save();
    
    res.status(200).json(reminder);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update reminder' });
  }
};

module.exports = { getReminders, createReminder, deleteReminder, toggleReminderStatus };