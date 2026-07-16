const chatService = require('../services/chatService');

const postChat = async (req, res) => {
  res.json(await chatService.respondToChat(req.body || {}));
};

module.exports = {
  postChat
};
