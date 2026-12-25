const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID);
const configuredSecret = String(process.env.JWT_SECRET || '').trim();

if (isProduction && configuredSecret.length < 32) {
  throw new Error('Production requires JWT_SECRET with at least 32 characters.');
}

const JWT_SECRET = configuredSecret || 'local-development-only-secret-change-me-2026';

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No authorization token found. Please log in again.' });
  }
  const token = authHeader.slice(7);
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }
  // Look the account up every time, so a deleted staff account or a changed role takes effect at once.
  const { pool } = require('../db/database');
  pool.query('SELECT id, username, role, hidden FROM admins WHERE id = $1', [payload.id])
    .then(({ rows }) => {
      if (!rows[0]) return res.status(401).json({ error: 'This admin account no longer exists. Please log in again.' });
      req.admin = { id: rows[0].id, username: rows[0].username, role: rows[0].role || 'super', fullAccess: Number(rows[0].hidden) === 1 };
      next();
    })
    .catch((err) => {
      console.error(err);
      res.status(500).json({ error: 'Could not check admin access.' });
    });
}

// Only the main admin may change things: exam switch, mock tests, grading, certificates, deleting, accounts.
function requireSuperAdmin(req, res, next) {
  requireAdminAuth(req, res, () => {
    if (req.admin.role !== 'super') {
      return res.status(403).json({ error: 'Only the main admin can do this.' });
    }
    next();
  });
}

// Creating accounts, changing passwords and bulk cleanup are off for the main admins listed in the panel.
function requireFullAccess(req, res, next) {
  requireSuperAdmin(req, res, () => {
    if (!req.admin.fullAccess) {
      return res.status(403).json({ error: 'Your account cannot do this.' });
    }
    next();
  });
}

function hashAttemptToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

function tokenMatches(token, expectedHash) {
  if (!token || !expectedHash) return false;
  const actual = Buffer.from(hashAttemptToken(token), 'hex');
  const expected = Buffer.from(String(expectedHash), 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

module.exports = { requireAdminAuth, requireSuperAdmin, requireFullAccess, JWT_SECRET, hashAttemptToken, tokenMatches };
