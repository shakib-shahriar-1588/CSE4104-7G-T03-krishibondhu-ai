const express = require('express');
const router = express.Router();
const { analyzeCropImage, upload } = require('../controllers/diseaseController');

router.post(
  '/scan',
  upload.fields([
    { name: 'images', maxCount: 3 },
    { name: 'image', maxCount: 1 }
  ]),
  analyzeCropImage
);

module.exports = router;