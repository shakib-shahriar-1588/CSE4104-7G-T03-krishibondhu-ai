const express = require('express');
const router = express.Router();
const { saveAdvice, getSavedAdvice, deleteSavedAdvice } = require('../controllers/savedController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, saveAdvice)
  .get(protect, getSavedAdvice);

router.route('/:id').delete(protect, deleteSavedAdvice);

module.exports = router;