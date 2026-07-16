const commuteService = require('../services/commuteService');

const getWeather = async (req, res) => {
  res.json(await commuteService.getWeather(req.query));
};

const getTraffic = async (req, res) => {
  res.json(await commuteService.getTraffic(req.query));
};

const getCommute = async (req, res) => {
  res.json(await commuteService.getCommute(req.query));
};

const getAlerts = (req, res) => {
  res.json(commuteService.getAlerts(req.query));
};

module.exports = {
  getAlerts,
  getCommute,
  getTraffic,
  getWeather
};
