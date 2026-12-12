const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/database');
const { JWT_SECRET } = require('../middleware/auth');
const { createFailureLimiter } = require('../middleware/rateLimit');

const router = express.Router();
const loginLimiter = createFailureLimiter({ windowMs: 15 * 60 * 1000, maxFailures: 10 });

router.post('/login', async (req, res) => {
  if (loginLimiter.isBlocked(req)) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes and try again.' });
  }

  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!username || !password) return res.status(400).json({ error: 'Please enter a username and password.' });

  try {
    const { rows } = await pool.query('SELECT * FROM admins WHERE username = $1', [username]);
    const admin = rows[0];
    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
      loginLimiter.recordFailure(req);
      return res.status(401).json({ error: 'Incorrect username or password.' });
    }

    loginLimiter.reset(req);
    const role = admin.role || 'super';
    const token = jwt.sign({ id: admin.id, username: admin.username, role }, JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, username: admin.username, role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not log in. Please try again.' });
  }
});

module.exports = router;
