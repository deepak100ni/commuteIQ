const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status = error.status || 500;
  res.status(status).json(error.details || {
    error: status === 500 ? 'Internal server error' : error.message
  });
};

module.exports = errorHandler;
