const express = require('express');
const router = express.Router();
const { getReminders, createReminder, deleteReminder, toggleReminderStatus } = require('../controllers/reminderController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getReminders)
  .post(protect, createReminder);

router.route('/:id')
  .delete(protect, deleteReminder)
  .put(protect, toggleReminderStatus);

module.exports = router;