const express = require('express');
const router = express.Router();
const { getWeather, searchLocations } = require('../controllers/weatherController');

// Dynamic search for villages / thanas / districts
router.get('/search', searchLocations);

// Get weather by city or lat/lon
router.get('/', getWeather);

module.exports = router;