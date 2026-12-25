// Mock exam days, computer seats and people who registered through the Telegram bot.
const { pool, usePostgres, ensureColumn } = require('./database');

const DEFAULT_CAPACITY = 20;
// The academy works in Tashkent time (UTC+5, no daylight saving), wherever the server runs.
const TIME_ZONE_OFFSET = '+05:00';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WEEKDAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];

const now = () => new Date().toISOString();
const sessionStart = (session) => Date.parse(`${session.exam_date}T${session.start_time}:00${TIME_ZONE_OFFSET}`);
const isUpcoming = (session) => sessionStart(session) > Date.now();

function formatDate(examDate) {
  const [year, month, day] = examDate.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${day}-${MONTHS[month - 1]}, ${weekday}`;
}

// "10:00" -> "09:30": when people should arrive.
function arrivalTime(startTime) {
  const [hours, minutes] = startTime.split(':').map(Number);
  const total = (hours * 60 + minutes - 30 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

async function ensureBookingSchema() {
  const id = usePostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  await pool.query(`CREATE TABLE IF NOT EXISTS mock_sessions (
    id ${id},
    exam_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT ${DEFAULT_CAPACITY},
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS bot_branches (
    id ${id},
    name TEXT NOT NULL UNIQUE
  )`);
  // chat_id is TEXT: Telegram ids do not fit into a 32-bit integer.
  await pool.query(`CREATE TABLE IF NOT EXISTS bot_users (
    chat_id TEXT PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    patronymic TEXT,
    age INTEGER,
    branch TEXT,
    phone TEXT,
    phone_extra TEXT,
    telegram_phone TEXT,
    state TEXT NOT NULL DEFAULT 'new',
    registered_at TEXT,
    created_at TEXT NOT NULL
  )`);
  // The bot used to ask for the age; now it asks for the date of birth ('YYYY-MM-DD').
  await ensureColumn('bot_users', 'birth_date', 'TEXT');
  await pool.query("UPDATE bot_users SET state = 'birth_date' WHERE state = 'age'");
  await pool.query(`CREATE TABLE IF NOT EXISTS bot_photos (
    id ${id},
    chat_id TEXT NOT NULL REFERENCES bot_users(chat_id) ON DELETE CASCADE,
    file_unique_id TEXT NOT NULL,
    mime TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (chat_id, file_unique_id)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS mock_bookings (
    id ${id},
    session_id INTEGER NOT NULL REFERENCES mock_sessions(id) ON DELETE CASCADE,
    chat_id TEXT NOT NULL REFERENCES bot_users(chat_id) ON DELETE CASCADE,
    seat_number INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked',
    created_at TEXT NOT NULL,
    cancelled_at TEXT,
    cancelled_by TEXT
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS bot_broadcasts (
    id ${id},
    audience TEXT NOT NULL,
    message TEXT NOT NULL,
    total INTEGER NOT NULL DEFAULT 0,
    sent INTEGER NOT NULL DEFAULT 0,
    failed_names TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'sending',
    created_by TEXT,
    created_at TEXT NOT NULL
  )`);
  await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_mock_sessions_slot ON mock_sessions(exam_date, start_time) WHERE status <> 'cancelled'");
  // These two indexes are what makes double booking impossible, even with simultaneous taps.
  await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_mock_bookings_seat ON mock_bookings(session_id, seat_number) WHERE status = 'booked'");
  await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_mock_bookings_person ON mock_bookings(session_id, chat_id) WHERE status = 'booked'");
  await pool.query('CREATE INDEX IF NOT EXISTS idx_mock_bookings_chat ON mock_bookings(chat_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_bot_photos_chat ON bot_photos(chat_id)');
  // A restart stops a running broadcast; show that instead of "sending" forever.
  await pool.query("UPDATE bot_broadcasts SET status = 'interrupted' WHERE status = 'sending'");
}

const SESSION_SELECT = `SELECT s.id, s.exam_date, s.start_time, s.capacity, s.status, COALESCE(b.booked, 0) AS booked
  FROM mock_sessions s
  LEFT JOIN (SELECT session_id, COUNT(*)::int AS booked FROM mock_bookings WHERE status = 'booked' GROUP BY session_id) b
    ON b.session_id = s.id`;

function withCounts(session) {
  const booked = Number(session.booked);
  return { ...session, booked, free: Math.max(0, session.capacity - booked), upcoming: isUpcoming(session) };
}

async function listSessions() {
  const { rows } = await pool.query(`${SESSION_SELECT} WHERE s.status <> 'cancelled' ORDER BY s.exam_date, s.start_time`);
  return rows.map(withCounts);
}

async function getSession(id) {
  const { rows } = await pool.query(`${SESSION_SELECT} WHERE s.id = $1 AND s.status <> 'cancelled'`, [id]);
  return rows[0] ? withCounts(rows[0]) : null;
}

// What the bot offers: open days that have not started yet.
async function bookableSessions() {
  return (await listSessions()).filter((session) => session.status === 'open' && session.upcoming);
}

async function upcomingBooking(chatId) {
  const { rows } = await pool.query(
    `SELECT b.id, b.session_id, b.seat_number, s.exam_date, s.start_time
     FROM mock_bookings b JOIN mock_sessions s ON s.id = b.session_id
     WHERE b.chat_id = $1 AND b.status = 'booked' AND s.status <> 'cancelled'
     ORDER BY s.exam_date, s.start_time`,
    [chatId]
  );
  return rows.find(isUpcoming) || null;
}

// Returns { booking } or { error: 'already' | 'closed' | 'full' }.
async function bookSeat(sessionId, chatId) {
  const existing = await upcomingBooking(chatId);
  if (existing) return { error: 'already', booking: existing };

  for (;;) {
    const session = await getSession(sessionId);
    if (!session || session.status !== 'open' || !session.upcoming) return { error: 'closed' };
    const { rows } = await pool.query("SELECT seat_number FROM mock_bookings WHERE session_id = $1 AND status = 'booked'", [sessionId]);
    const taken = new Set(rows.map((row) => row.seat_number));
    let seat = 1;
    while (taken.has(seat)) seat += 1;
    if (seat > session.capacity) return { error: 'full' };
    const inserted = await pool.query(
      "INSERT INTO mock_bookings (session_id, chat_id, seat_number, status, created_at) VALUES ($1, $2, $3, 'booked', $4) ON CONFLICT DO NOTHING",
      [sessionId, chatId, seat, now()]
    );
    if (inserted.rowCount) return { booking: { ...session, seat_number: seat } };
    // Somebody took this seat a moment earlier (or this person double-tapped): look again.
    const mine = await upcomingBooking(chatId);
    if (mine) return { error: 'already', booking: mine };
  }
}

async function cancelBooking(bookingId, cancelledBy, chatId = null) {
  const params = [now(), cancelledBy, bookingId];
  if (chatId) params.push(chatId);
  const result = await pool.query(
    `UPDATE mock_bookings SET status = 'cancelled', cancelled_at = $1, cancelled_by = $2
     WHERE id = $3 AND status = 'booked'${chatId ? ' AND chat_id = $4' : ''}`,
    params
  );
  return result.rowCount > 0;
}

module.exports = {
  DEFAULT_CAPACITY,
  now, formatDate, arrivalTime, isUpcoming, sessionStart,
  ensureBookingSchema, listSessions, getSession, bookableSessions, upcomingBooking, bookSeat, cancelBooking,
};
