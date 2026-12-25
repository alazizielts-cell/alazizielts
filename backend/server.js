require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { ensureSchema, usePostgres, pool, isProduction } = require('./db/database');
const { validateBuiltInTests } = require('./db/integrityCheck');
const { ensureBookingSchema } = require('./db/mockBookings');
const { startBot, stopBot } = require('./telegram/bot');

const testsRouter = require('./routes/tests');
const attemptsRouter = require('./routes/attempts');
const adminAuthRouter = require('./routes/adminAuth');

const app = express();
const PORT = process.env.PORT || 4000;

// Railway/Netlify/Render run the app behind a reverse proxy. Without this, req.ip is the
// proxy's address and every student would share one rate-limit bucket.
// TRUST_PROXY: number of proxy hops (default 1 in production), "true", or "false".
const trustProxySetting = String(process.env.TRUST_PROXY ?? (isProduction ? '1' : '')).trim().toLowerCase();
if (trustProxySetting && trustProxySetting !== 'false' && trustProxySetting !== '0') {
  app.set('trust proxy', /^\d+$/.test(trustProxySetting) ? Number(trustProxySetting) : trustProxySetting === 'true' ? true : trustProxySetting);
}

// CORS: FRONTEND_URL may hold one origin or a comma-separated list (e.g. Netlify + custom domain).
// If it is empty, all origins are allowed - fine for local development only.
const allowedOrigins = String(process.env.FRONTEND_URL || '')
  .split(',')
  .map((value) => value.trim().replace(/\/$/, ''))
  .filter(Boolean);
if (isProduction && !allowedOrigins.length) {
  console.warn('WARNING: FRONTEND_URL is not set; the API accepts requests from any website.');
}
app.use(cors(allowedOrigins.length ? { origin: allowedOrigins } : {}));

// Photos for certificates arrive as base64 JSON (about 1.33x the file size).
app.use('/api/attempts/:id/photo', express.json({ limit: '3mb' }));
app.use(express.json({ limit: '1mb' }));
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (req.path.includes('/attempts/') || req.path.includes('/admin/')) res.setHeader('Cache-Control', 'no-store');
  next();
});

// serve audio and other static files from /uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '7d',
  immutable: true,
  acceptRanges: true,
}));

// API routes
app.use('/api/tests', testsRouter);
app.use('/api/attempts', attemptsRouter);
app.use('/api/admin', adminAuthRouter);
app.use('/api/admin', require('./routes/adminManage'));
app.use('/api/admin/mock', require('./routes/mockSeats'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'AL-AZIZ IELTS Mock backend is running' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

ensureSchema()
  .then(ensureBookingSchema)
  .then(validateBuiltInTests)
  .then(() => {
    const server = app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT} (${usePostgres ? 'PostgreSQL' : 'SQLite'})`);
      attemptsRouter.startWritingWorker();
      startBot().catch((err) => console.error('Telegram bot stopped:', err.message));
      if (!process.env.OPENAI_API_KEY) console.warn('OPENAI_API_KEY is not set: Writing waits in the AI queue until a key is added.');
    });
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
    server.requestTimeout = 120000;
    const shutdown = () => {
      stopBot();
      server.close(() => pool.end().finally(() => process.exit(0)));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  })
  .catch((err) => {
    console.error('Failed to set up the database schema:', err);
    process.exit(1);
  });
