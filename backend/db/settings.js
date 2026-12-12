// Small key/value store for switches the admin changes at runtime (e.g. exam open/closed).
const { pool } = require('./database');

const DEFAULTS = { exam_open: 'true' };

async function getSetting(key) {
  const { rows } = await pool.query('SELECT value FROM app_settings WHERE key = $1', [key]);
  return rows[0] ? rows[0].value : (DEFAULTS[key] ?? null);
}

async function setSetting(key, value) {
  const text = String(value);
  const updated = await pool.query('UPDATE app_settings SET value = $1 WHERE key = $2', [text, key]);
  if (!updated.rowCount) await pool.query('INSERT INTO app_settings (key, value) VALUES ($1, $2)', [key, text]);
  return text;
}

async function isExamOpen() {
  return (await getSetting('exam_open')) !== 'false';
}

module.exports = { getSetting, setSetting, isExamOpen };
