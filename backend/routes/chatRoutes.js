const express = require('express');
const chatController = require('../controllers/chatController');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

router.post('/chat', asyncHandler(chatController.postChat));

module.exports = router;
