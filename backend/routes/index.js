const express = require('express');
const chatRoutes = require('./chatRoutes');
const commuteRoutes = require('./commuteRoutes');

const router = express.Router();

router.use(commuteRoutes);
router.use(chatRoutes);

module.exports = router;
