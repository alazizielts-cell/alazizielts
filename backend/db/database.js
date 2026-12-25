const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');

const usePostgres = Boolean(process.env.DATABASE_URL);
const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID);

let pool;
let db = null;
let databasePath = null;

if (usePostgres) {
  const { Pool, types } = require('pg');
  // Return DATE columns (birth_date) as plain 'YYYY-MM-DD' text, the same as SQLite does.
  // Otherwise pg turns them into JS Date objects and certificates print "Invalid Date".
  types.setTypeParser(1082, (value) => value);
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Math.max(2, Number(process.env.DB_POOL_MAX) || 10),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    statement_timeout: 15000,
    // Railway's managed Postgres uses a self-signed certificate, so certificate verification is
    // off by default (traffic is still encrypted). Set PGSSL_REJECT_UNAUTHORIZED=true for a
    // provider with a publicly trusted certificate to also verify the server identity.
    // Railway's private network (*.railway.internal) and local servers need no SSL.
    ssl: process.env.PGSSLMODE === 'disable' || /sslmode=disable/i.test(process.env.DATABASE_URL)
      || /@[^/]*(\.railway\.internal|localhost|127\.0\.0\.1)(:|\/)/i.test(process.env.DATABASE_URL)
      ? false
      : { rejectUnauthorized: String(process.env.PGSSL_REJECT_UNAUTHORIZED || '').toLowerCase() === 'true' },
  });
  pool.on('error', (error) => console.error('Idle PostgreSQL client error:', error));
} else {
  if (isProduction) {
    console.warn('WARNING: DATABASE_URL is not set, so SQLite is used. On Railway the disk is wiped on every deploy and ALL RESULTS WILL BE LOST. Add a PostgreSQL database and set DATABASE_URL=${{Postgres.DATABASE_URL}}.');
  }
  const Database = require('better-sqlite3');
  databasePath = process.env.SQLITE_PATH || path.join(__dirname, 'ielts.db');
  db = new Database(databasePath, { timeout: 10000 });
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('busy_timeout = 10000');
  db.pragma('foreign_keys = ON');
  db.pragma('temp_store = MEMORY');
  db.pragma('cache_size = -32000');

  function convertPostgresQuery(sql, params = []) {
    const orderedParams = [];
    const converted = sql
      .replace(/COUNT\(\*\)::int/gi, 'COUNT(*)')
      .replace(/NOW\(\)/gi, 'CURRENT_TIMESTAMP')
      .replace(/to_char\(started_at,\s*'YYYY-MM'\)/gi, "strftime('%Y-%m', started_at)")
      .replace(/\$(\d+)/g, (_, number) => {
        orderedParams.push(params[Number(number) - 1]);
        return '?';
      });
    return { sql: converted, params: orderedParams };
  }

  async function query(sql, params = []) {
    const converted = convertPostgresQuery(sql, params);
    const trimmed = converted.sql.trim();

    if (converted.params.length === 0 && trimmed.includes(';')) {
      db.exec(trimmed);
      return { rows: [], rowCount: 0 };
    }
    if (/^(BEGIN|COMMIT|ROLLBACK)\b/i.test(trimmed)) {
      db.exec(trimmed);
      return { rows: [], rowCount: 0 };
    }

    const statement = db.prepare(trimmed);
    if (statement.reader) {
      const rows = statement.all(...converted.params);
      return { rows, rowCount: rows.length };
    }
    const result = statement.run(...converted.params);
    return { rows: [], rowCount: result.changes, lastInsertRowid: Number(result.lastInsertRowid) };
  }

  pool = {
    query,
    async connect() {
      return { query, release() {} };
    },
    async end() {
      if (db?.open) db.close();
    },
    on() {},
  };
}

async function ensureSchema() {
  if (usePostgres) {
    await ensurePostgresSchema();
  } else {
    ensureSqliteSchema();
  }

  await ensureMigrations();
  await ensureDefaultAdmin();
  await ensureHiddenAdmin();
}

function ensureSqliteSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      first_name TEXT,
      family_name TEXT,
      birth_year INTEGER,
      birth_date TEXT,
      phone TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      test_number INTEGER NOT NULL UNIQUE,
      audio_path TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      section TEXT NOT NULL DEFAULT 'listening',
      part_number INTEGER NOT NULL,
      question_number INTEGER NOT NULL,
      question_type TEXT NOT NULL,
      question_text TEXT,
      options_json TEXT,
      correct_answer TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      started_at TEXT DEFAULT CURRENT_TIMESTAMP,
      finished_at TEXT,
      listening_score INTEGER,
      listening_band REAL,
      reading_score INTEGER,
      reading_band REAL,
      writing_task1_text TEXT,
      writing_task2_text TEXT,
      writing_task1_band REAL,
      writing_task2_band REAL,
      writing_band REAL,
      writing_feedback TEXT,
      writing_graded_at TEXT,
      speaking_band REAL,
      speaking_graded_at TEXT,
      total_score INTEGER,
      total_questions INTEGER,
      band_score REAL,
      overall_band REAL,
      certificate_released INTEGER DEFAULT 0,
      certificate_token TEXT,
      resume_code TEXT,
      attempt_access_token_hash TEXT,
      candidate_id TEXT,
      sex TEXT,
      status TEXT DEFAULT 'in_progress'
    );
    CREATE TABLE IF NOT EXISTS attempt_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      student_answer TEXT,
      is_correct INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS attempt_progress (
      attempt_id INTEGER PRIMARY KEY REFERENCES attempts(id) ON DELETE CASCADE,
      current_section TEXT NOT NULL DEFAULT 'listening',
      current_part INTEGER NOT NULL DEFAULT 1,
      listening_answers TEXT NOT NULL DEFAULT '{}',
      reading_answers TEXT NOT NULL DEFAULT '{}',
      writing_task1_text TEXT NOT NULL DEFAULT '',
      writing_task2_text TEXT NOT NULL DEFAULT '',
      listening_time_left INTEGER NOT NULL DEFAULT 2100,
      reading_time_left INTEGER NOT NULL DEFAULT 3600,
      writing_time_left INTEGER NOT NULL DEFAULT 3600,
      audio_position REAL NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function ensurePostgresSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      first_name TEXT,
      family_name TEXT,
      birth_year INTEGER,
      birth_date DATE,
      phone TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS tests (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      test_number INTEGER NOT NULL UNIQUE,
      audio_path TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS questions (
      id SERIAL PRIMARY KEY,
      test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      section TEXT NOT NULL DEFAULT 'listening',
      part_number INTEGER NOT NULL,
      question_number INTEGER NOT NULL,
      question_type TEXT NOT NULL,
      question_text TEXT,
      options_json TEXT,
      correct_answer TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id SERIAL PRIMARY KEY,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      started_at TIMESTAMPTZ DEFAULT NOW(),
      finished_at TIMESTAMPTZ,
      listening_score INTEGER,
      listening_band DOUBLE PRECISION,
      reading_score INTEGER,
      reading_band DOUBLE PRECISION,
      writing_task1_text TEXT,
      writing_task2_text TEXT,
      writing_task1_band DOUBLE PRECISION,
      writing_task2_band DOUBLE PRECISION,
      writing_band DOUBLE PRECISION,
      writing_feedback TEXT,
      writing_graded_at TIMESTAMPTZ,
      speaking_band DOUBLE PRECISION,
      speaking_graded_at TIMESTAMPTZ,
      total_score INTEGER,
      total_questions INTEGER,
      band_score DOUBLE PRECISION,
      overall_band DOUBLE PRECISION,
      certificate_released INTEGER DEFAULT 0,
      certificate_token TEXT,
      resume_code TEXT,
      attempt_access_token_hash TEXT,
      candidate_id TEXT,
      sex TEXT,
      status TEXT DEFAULT 'in_progress'
    );
    CREATE TABLE IF NOT EXISTS attempt_answers (
      id SERIAL PRIMARY KEY,
      attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      student_answer TEXT,
      is_correct INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS attempt_progress (
      attempt_id INTEGER PRIMARY KEY REFERENCES attempts(id) ON DELETE CASCADE,
      current_section TEXT NOT NULL DEFAULT 'listening',
      current_part INTEGER NOT NULL DEFAULT 1,
      listening_answers TEXT NOT NULL DEFAULT '{}',
      reading_answers TEXT NOT NULL DEFAULT '{}',
      writing_task1_text TEXT NOT NULL DEFAULT '',
      writing_task2_text TEXT NOT NULL DEFAULT '',
      listening_time_left INTEGER NOT NULL DEFAULT 2100,
      reading_time_left INTEGER NOT NULL DEFAULT 3600,
      writing_time_left INTEGER NOT NULL DEFAULT 3600,
      audio_position DOUBLE PRECISION NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
}

async function ensureMigrations() {
  await ensureColumn('students', 'birth_date', usePostgres ? 'DATE' : 'TEXT');
  await ensureColumn('students', 'first_name', 'TEXT');
  await ensureColumn('students', 'family_name', 'TEXT');
  await ensureColumn('tests', 'is_active', 'INTEGER NOT NULL DEFAULT 1');
  await ensureColumn('attempts', 'speaking_band', usePostgres ? 'DOUBLE PRECISION' : 'REAL');
  await ensureColumn('attempts', 'speaking_graded_at', usePostgres ? 'TIMESTAMPTZ' : 'TEXT');
  await ensureColumn('attempts', 'certificate_released', 'INTEGER DEFAULT 0');
  await ensureColumn('attempts', 'certificate_token', 'TEXT');
  await ensureColumn('attempts', 'overall_band', usePostgres ? 'DOUBLE PRECISION' : 'REAL');
  await ensureColumn('attempts', 'resume_code', 'TEXT');
  await ensureColumn('attempts', 'attempt_access_token_hash', 'TEXT');
  await ensureColumn('attempts', 'candidate_id', 'TEXT');
  await ensureColumn('attempts', 'sex', 'TEXT');
  await ensureColumn('attempts', 'school', 'TEXT');
  await ensureColumn('attempts', 'class_name', 'TEXT');
  // Admin roles: 'super' sees and changes everything, 'staff' only views results, codes and statistics.
  await ensureColumn('admins', 'role', "TEXT NOT NULL DEFAULT 'super'");
  // Hidden admin: configured only through env, never listed or editable in the admin panel.
  await ensureColumn('admins', 'hidden', 'INTEGER NOT NULL DEFAULT 0');
  // Writing AI grading runs in the background: pending -> grading -> graded | failed (| manual).
  await ensureColumn('attempts', 'writing_grading_status', 'TEXT');
  await ensureColumn('attempts', 'writing_grading_error', 'TEXT');
  await ensureColumn('attempts', 'writing_grading_tries', 'INTEGER DEFAULT 0');
  await pool.query("UPDATE attempts SET writing_grading_status = 'graded' WHERE writing_grading_status IS NULL AND writing_band IS NOT NULL");
  await pool.query(`UPDATE attempts SET writing_grading_status = 'pending', writing_grading_tries = 0
    WHERE writing_grading_status IS NULL AND writing_band IS NULL AND status = 'completed'
      AND ((writing_task1_text IS NOT NULL AND writing_task1_text != '') OR (writing_task2_text IS NOT NULL AND writing_task2_text != ''))`);
  // A restart in the middle of grading leaves 'grading' behind; put those back in the queue.
  await pool.query("UPDATE attempts SET writing_grading_status = 'pending' WHERE writing_grading_status = 'grading'");
  await pool.query('CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  // Candidate photo for the certificate, stored in the database (Railway's disk is wiped on every deploy).
  await pool.query(`CREATE TABLE IF NOT EXISTS attempt_photos (
    attempt_id INTEGER PRIMARY KEY REFERENCES attempts(id) ON DELETE CASCADE,
    mime TEXT NOT NULL,
    data TEXT NOT NULL
  )`);

  await ensureResumeCodes();
  await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_attempts_resume_code ON attempts(resume_code) WHERE resume_code IS NOT NULL');
  await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_attempts_certificate_token ON attempts(certificate_token) WHERE certificate_token IS NOT NULL');

  // Remove historical duplicate submissions before enforcing one answer per question/attempt.
  await pool.query(`DELETE FROM attempt_answers WHERE id NOT IN (
    SELECT MAX(id) FROM attempt_answers GROUP BY attempt_id, question_id
  )`);
  await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_attempt_answers_unique ON attempt_answers(attempt_id, question_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_questions_test_section ON questions(test_id, section, question_number)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_attempts_started_at ON attempts(started_at DESC)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_attempts_status ON attempts(status)');

  // Old builds used 60 minutes for Listening. Cap unfinished Listening sessions to 35 minutes.
  await pool.query("UPDATE attempt_progress SET listening_time_left = 2100 WHERE current_section = 'listening' AND listening_time_left > 2100");
  await pool.query("UPDATE tests SET title = 'Cambridge 17 Mock ' || test_number WHERE test_number BETWEEN 1 AND 4");
}

async function ensureColumn(table, column, definition) {
  if (usePostgres) {
    const { rows } = await pool.query(
      `SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
      [table, column]
    );
    if (!rows[0]) await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    return;
  }
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((item) => item.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

async function ensureDefaultAdmin() {
  const configuredUsername = String(process.env.ADMIN_USERNAME || '').trim();
  const configuredPassword = String(process.env.ADMIN_PASSWORD || '');

  if (isProduction && (!configuredUsername || configuredPassword.length < 10)) {
    throw new Error('Production requires ADMIN_USERNAME and ADMIN_PASSWORD (minimum 10 characters).');
  }

  const username = configuredUsername || 'admin';
  const password = configuredPassword || 'admin123';
  const { rows } = await pool.query('SELECT * FROM admins WHERE username = $1', [username]);
  if (rows[0] && rows[0].role !== 'super') {
    // The account from ADMIN_USERNAME is always the main (super) admin.
    await pool.query("UPDATE admins SET role = 'super' WHERE id = $1", [rows[0].id]);
  }
  if (!rows[0]) {
    const hash = bcrypt.hashSync(password, 12);
    await pool.query("INSERT INTO admins (username, password_hash, role) VALUES ($1, $2, 'super')", [username, hash]);
    if (isProduction) console.log(`Admin account created: ${username}`);
    else console.log('Local admin created -> login: admin / password: admin123 (development only)');
  } else if (configuredPassword && !bcrypt.compareSync(configuredPassword, rows[0].password_hash)) {
    const hash = bcrypt.hashSync(configuredPassword, 12);
    await pool.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hash, rows[0].id]);
    console.log(`Admin password synchronized from environment for: ${username}`);
  }

  // A database migrated from an old build may still contain the historical
  // admin/admin123 account. In production, remove it only when it is provably
  // still using that known default password and a different configured admin
  // is now in use. This never deletes an intentionally changed account.
  if (isProduction && username !== 'admin') {
    const { rows: legacyRows } = await pool.query("SELECT * FROM admins WHERE username = 'admin'");
    const legacy = legacyRows[0];
    if (legacy && bcrypt.compareSync('admin123', legacy.password_hash)) {
      await pool.query('DELETE FROM admins WHERE id = $1', [legacy.id]);
      console.log('Removed insecure legacy default admin account.');
    }
  }
}

// A second, hidden main admin. Its login and password live only in the server
// environment (HIDDEN_ADMIN_USERNAME / HIDDEN_ADMIN_PASSWORD). It never appears in
// the admin list and other admins cannot change or delete it. Removing the env
// variables removes the account on the next start.
async function ensureHiddenAdmin() {
  const username = String(process.env.HIDDEN_ADMIN_USERNAME || '').trim();
  const password = String(process.env.HIDDEN_ADMIN_PASSWORD || '');
  const mainUsername = String(process.env.ADMIN_USERNAME || 'admin').trim();
  if (!username || password.length < 10 || username === mainUsername) {
    await pool.query('DELETE FROM admins WHERE hidden = 1');
    if (username) console.warn('Hidden admin skipped: needs a different username and a password of at least 10 characters.');
    return;
  }
  await pool.query('DELETE FROM admins WHERE hidden = 1 AND username <> $1', [username]);
  const { rows } = await pool.query('SELECT * FROM admins WHERE username = $1', [username]);
  const hash = bcrypt.hashSync(password, 12);
  if (!rows[0]) {
    await pool.query("INSERT INTO admins (username, password_hash, role, hidden) VALUES ($1, $2, 'super', 1)", [username, hash]);
  } else {
    await pool.query("UPDATE admins SET password_hash = $1, role = 'super', hidden = 1 WHERE id = $2", [hash, rows[0].id]);
  }
}

async function ensureResumeCodes() {
  const { rows: existingRows } = await pool.query('SELECT resume_code FROM attempts WHERE resume_code IS NOT NULL');
  const usedCodes = new Set(existingRows.map((row) => row.resume_code));
  const { rows: missing } = await pool.query("SELECT id FROM attempts WHERE resume_code IS NULL OR length(resume_code) != 6");
  for (const attempt of missing) {
    let code;
    do code = String(crypto.randomInt(100000, 1000000)); while (usedCodes.has(code));
    usedCodes.add(code);
    await pool.query('UPDATE attempts SET resume_code = $1 WHERE id = $2', [code, attempt.id]);
  }
}

module.exports = { pool, ensureSchema, ensureColumn, db, databasePath, usePostgres, isProduction };
