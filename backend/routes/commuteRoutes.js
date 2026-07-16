const express = require('express');
const commuteController = require('../controllers/commuteController');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/weather', asyncHandler(commuteController.getWeather));
router.get('/traffic', asyncHandler(commuteController.getTraffic));
router.get('/commute', asyncHandler(commuteController.getCommute));
router.get('/alerts', commuteController.getAlerts);

module.exports = router;
