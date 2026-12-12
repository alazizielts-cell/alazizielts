// Main-admin tools: exam open/closed switch and admin accounts.
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db/database');
const { requireAdminAuth, requireSuperAdmin } = require('../middleware/auth');
const { isExamOpen, setSetting } = require('../db/settings');
 
const router = express.Router();
const ROLES = ['super', 'staff'];
 
// GET /api/admin/me -> who is logged in (every admin; the UI hides sections by role)
router.get('/me', requireAdminAuth, (req, res) => {
  res.json({ id: req.admin.id, username: req.admin.username, role: req.admin.role });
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
router.post('/users', requireSuperAdmin, async (req, res) => {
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
 
module.exports = router;
 
