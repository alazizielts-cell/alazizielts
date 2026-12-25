// Main-admin tools: exam open/closed switch and admin accounts.
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db/database');
const { requireAdminAuth, requireSuperAdmin, requireFullAccess } = require('../middleware/auth');
const { isExamOpen, setSetting } = require('../db/settings');

const router = express.Router();
const ROLES = ['super', 'staff'];

// GET /api/admin/me -> who is logged in (every admin; the UI hides sections by role)
router.get('/me', requireAdminAuth, (req, res) => {
  res.json({ id: req.admin.id, username: req.admin.username, role: req.admin.role, full_access: req.admin.fullAccess });
});

// GET /api/admin/settings -> current switches (every admin can see them)
router.get('/settings', requireAdminAuth, async (req, res) => {
  try {
    res.json({ exam_open: await isExamOpen() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load settings.' });
  }
});

// PATCH /api/admin/settings { exam_open } -> open or close new mock starts
router.patch('/settings', requireSuperAdmin, async (req, res) => {
  if (typeof req.body.exam_open !== 'boolean') return res.status(400).json({ error: 'exam_open must be true or false.' });
  try {
    await setSetting('exam_open', req.body.exam_open ? 'true' : 'false');
    console.log(`Exam ${req.body.exam_open ? 'OPENED' : 'CLOSED'} by ${req.admin.username}`);
    res.json({ exam_open: await isExamOpen() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save settings.' });
  }
});

// GET /api/admin/users -> all admin accounts
router.get('/users', requireSuperAdmin, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, username, role, created_at FROM admins WHERE COALESCE(hidden, 0) = 0 ORDER BY id');
    res.json(rows.map((row) => ({ ...row, role: row.role || 'super', is_me: row.id === req.admin.id })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load admin accounts.' });
  }
});

function validUsername(value) {
  return /^[A-Za-z0-9._-]{3,30}$/.test(value);
}

// POST /api/admin/users { username, password, role } -> new account
router.post('/users', requireFullAccess, async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const role = ROLES.includes(req.body.role) ? req.body.role : 'staff';
  if (!validUsername(username)) return res.status(400).json({ error: 'Username: 3-30 letters, digits, dot, dash or underscore.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  try {
    const { rows: existing } = await pool.query('SELECT id FROM admins WHERE username = $1', [username]);
    if (existing[0]) return res.status(409).json({ error: 'This username is already taken.' });
    await pool.query('INSERT INTO admins (username, password_hash, role) VALUES ($1, $2, $3)', [username, bcrypt.hashSync(password, 12), role]);
    res.status(201).json({ success: true, username, role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create the account.' });
  }
});

// PATCH /api/admin/users/:id { password?, role? } -> reset a password or change a role
router.patch('/users/:id', requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (req.body.password !== undefined && !req.admin.fullAccess) {
    return res.status(403).json({ error: 'Your account cannot change passwords.' });
  }
  try {
    const { rows } = await pool.query('SELECT id, username, role FROM admins WHERE id = $1 AND COALESCE(hidden, 0) = 0', [id]);
    const target = rows[0];
    if (!target) return res.status(404).json({ error: 'Account not found.' });
    if (req.body.role !== undefined) {
      if (!ROLES.includes(req.body.role)) return res.status(400).json({ error: 'Unknown role.' });
      if (target.id === req.admin.id && req.body.role !== 'super') return res.status(400).json({ error: 'You cannot remove your own main-admin access.' });
      await pool.query('UPDATE admins SET role = $1 WHERE id = $2', [req.body.role, id]);
    }
    if (req.body.password !== undefined) {
      const password = String(req.body.password);
      if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
      await pool.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [bcrypt.hashSync(password, 12), id]);
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update the account.' });
  }
});

// DELETE /api/admin/users/:id -> remove an account (never your own)
router.delete('/users/:id', requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.admin.id) return res.status(400).json({ error: 'You cannot delete your own account.' });
  try {
    const deleted = await pool.query('DELETE FROM admins WHERE id = $1 AND COALESCE(hidden, 0) = 0', [id]);
    if (!deleted.rowCount) return res.status(404).json({ error: 'Account not found.' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete the account.' });
  }
});

// ============ Bulk cleanup ============
// Each target deletes one group; child rows (answers, photos, seats) go with it through ON DELETE CASCADE.
const CLEANUP = {
  bookings: ['DELETE FROM mock_bookings'],
  sessions: ['DELETE FROM mock_sessions'],
  people: ['DELETE FROM bot_users', 'DELETE FROM bot_broadcasts'],
  students: ['DELETE FROM attempts', 'DELETE FROM students'],
};
const CLEANUP_WORD = 'TOZALASH';

async function cleanupCounts() {
  const count = async (sql) => Number((await pool.query(sql)).rows[0].count);
  return {
    bookings: await count("SELECT COUNT(*)::int AS count FROM mock_bookings WHERE status = 'booked'"),
    sessions: await count("SELECT COUNT(*)::int AS count FROM mock_sessions WHERE status <> 'cancelled'"),
    people: await count('SELECT COUNT(*)::int AS count FROM bot_users WHERE registered_at IS NOT NULL'),
    students: await count('SELECT COUNT(*)::int AS count FROM attempts'),
  };
}

// GET /api/admin/cleanup -> how much each target would delete
router.get('/cleanup', requireFullAccess, async (req, res) => {
  try {
    res.json(await cleanupCounts());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ma'lumotlarni yuklab bo'lmadi." });
  }
});

// POST /api/admin/cleanup { targets: [...], confirm: 'TOZALASH' } -> cannot be undone
router.post('/cleanup', requireFullAccess, async (req, res) => {
  const targets = Array.isArray(req.body.targets) ? [...new Set(req.body.targets)] : [];
  if (!targets.length || !targets.every((target) => Object.hasOwn(CLEANUP, target))) return res.status(400).json({ error: 'Nimani tozalashni tanlang.' });
  if (req.body.confirm !== CLEANUP_WORD) return res.status(400).json({ error: `Tasdiqlash uchun ${CLEANUP_WORD} deb yozing.` });
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    for (const target of targets) for (const sql of CLEANUP[target]) await client.query(sql);
    await client.query('COMMIT');
    console.log(`Cleanup by ${req.admin.username}: ${targets.join(', ')}`);
    res.json(await cleanupCounts());
  } catch (err) {
    await client?.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: "Tozalab bo'lmadi. Hech narsa o'chirilmadi." });
  } finally {
    client?.release();
  }
});

module.exports = router;
