const express = require('express');
const router = express.Router();
const { createRecord, getRecords, updateRecord, deleteRecord } = require('../controllers/farmController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createRecord)
  .get(protect, getRecords);

router.route('/:id')
  .put(protect, updateRecord) // <-- New Edit route
  .delete(protect, deleteRecord);

module.exports = router;