const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const loadBackendEnv = () => {
  const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
  dotenv.config({ path: path.join(__dirname, envFile), quiet: true });
};

loadBackendEnv();

const getGoogleMapsApiKey = () => (
  process.env.VITE_GOOGLE_MAPS_API_KEY || ''
).trim();

const getGoogleWeatherApiKey = () => (
  process.env.GOOGLE_WEATHER_API_KEY || ''
).trim();

const appendPortalAppParam = (html, appId) => {
  if (!appId) return html;

  const encodedAppId = encodeURIComponent(String(appId));
  return html.replace(
    /(src|href)="(\/(?:assets\/[^"?#]+|favicon\.ico))"/g,
    (match, attribute, assetPath) => `${attribute}="${assetPath}?app=${encodedAppId}"`
  );
};

const injectRuntimeConfig = html => {
  const config = {
    googleMapsApiKey: getGoogleMapsApiKey()
  };
  const script = `<script>window.__COMMUTEIQ_CONFIG__=${JSON.stringify(config)};</script>`;

  return html.includes('</head>')
    ? html.replace('</head>', `    ${script}\n  </head>`)
    : `${script}${html}`;
};

const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/api/config/status', (req, res) => {
    res.json({
      googleMapsApiKeyConfigured: Boolean(getGoogleMapsApiKey()),
      googleWeatherApiKeyConfigured: Boolean(getGoogleWeatherApiKey()),
      acceptedVariableNames: [
        'VITE_GOOGLE_MAPS_API_KEY',
        'GOOGLE_WEATHER_API_KEY'
      ]
    });
  });
  app.use('/api', apiRoutes);

  if (process.env.NODE_ENV === 'production') {
    const publicPath = path.join(__dirname, 'public');
    const indexPath = path.join(publicPath, 'index.html');

    app.use(express.static(publicPath, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }

      fs.readFile(indexPath, 'utf8', (error, html) => {
        if (error) {
          return next(error);
        }

        const htmlWithConfig = injectRuntimeConfig(html);
        res.type('html').send(appendPortalAppParam(htmlWithConfig, req.query.app));
      });
    });
  }

  app.use(errorHandler);

  return app;
};

createApp.getGoogleMapsApiKey = getGoogleMapsApiKey;
createApp.getGoogleWeatherApiKey = getGoogleWeatherApiKey;

module.exports = createApp;
