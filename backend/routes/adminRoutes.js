const express = require('express');
const router = express.Router();
const { 
  getUsers, 
  toggleUserStatus, 
  getFlaggedFeedback, 
  reviewFeedback,
  getActivityLogs // NEW
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

router.use(protect);
router.use(admin);

router.get('/users', getUsers);
router.put('/users/:id/status', toggleUserStatus);
router.get('/feedback', getFlaggedFeedback);
router.put('/feedback/:id', reviewFeedback);
router.get('/logs', getActivityLogs); // NEW

module.exports = router;