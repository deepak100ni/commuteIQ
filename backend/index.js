const createApp = require('./app');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const app = createApp();

const server = app.listen(PORT, HOST, () => {
  console.info(`Smart commute API running on http://${HOST}:${PORT}`);
});

const shutdown = signal => {
  console.log(`Received ${signal}; shutting down gracefully.`);
  server.close(error => {
    if (error) {
      console.error('Error while closing server:', error);
      process.exit(1);
    }

    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
