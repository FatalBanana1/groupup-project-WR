const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cookies = require('cookie-parser');
const { production } = require('./config');
const api = require('./routes/api');

const app = express();
app.use(helmet({
  contentSecurityPolicy: { directives: {
    imgSrc: ["'self'", 'https:', 'data:'],
    upgradeInsecureRequests: production ? [] : null,
  } },
  strictTransportSecurity: production,
}));
app.use(express.json({ limit: '32kb' }), cookies());
app.use('/api', api);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Unknown endpoint.' }));

const root = path.resolve(__dirname, '../frontend/dist');
app.use(express.static(root, { index: false }));
app.get(/.*/, (req, res) => {
  if (path.extname(req.path) || !req.accepts('html')) return res.sendStatus(404);
  res.set('Cache-Control', 'no-cache').sendFile('index.html', { root });
});

app.use((err, _req, res, _next) => {
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ message: 'That entry already exists. Check the username or email for new accounts.' });
  }
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({ message: err.errors.map(e => e.message).join(' ') });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err.name, err.message);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong. Please try again.' :
    err.type === 'entity.parse.failed' ? 'Invalid JSON.' : err.message });
});
module.exports = app;
