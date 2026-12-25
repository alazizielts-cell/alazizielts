// Admin side of the Telegram booking: exam days, seats, registered people, messages, branches.
const express = require('express');
const { pool } = require('../db/database');
const { requireAdminAuth, requireSuperAdmin } = require('../middleware/auth');
const bookings = require('../db/mockBookings');
const { status: botStatus } = require('../telegram/bot');
const { startBroadcast, sendText } = require('../telegram/broadcast');
const { isConfigured } = require('../telegram/api');

const router = express.Router();

const route = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server xatosi. Yana bir marta urinib ko'ring." });
  }
};
const fail = (res, code, error) => res.status(code).json({ error });

const PERSON_COLUMNS = `u.chat_id, u.username, u.first_name, u.last_name, u.patronymic, u.birth_date, u.age, u.branch,
  u.phone, u.phone_extra, u.telegram_phone, u.registered_at`;

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
  && new Date(value).toISOString().startsWith(value);
const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isCapacity = (value) => Number.isInteger(value) && value >= 1 && value <= 200;

// GET /overview -> all days, bot status, branches
router.get('/overview', requireAdminAuth, route(async (req, res) => {
  const [sessions, branches] = await Promise.all([
    bookings.listSessions(),
    pool.query('SELECT id, name FROM bot_branches ORDER BY id'),
  ]);
  res.json({
    sessions,
    branches: branches.rows,
    default_capacity: bookings.DEFAULT_CAPACITY,
    bot: { configured: isConfigured(), running: botStatus.running, username: botStatus.username, error: botStatus.error },
  });
}));

// POST /sessions { exam_date, times: ["10:00"], capacity }
router.post('/sessions', requireSuperAdmin, route(async (req, res) => {
  const examDate = String(req.body.exam_date || '');
  const times = [...new Set(Array.isArray(req.body.times) ? req.body.times.map(String) : [])].sort();
  const capacity = Number(req.body.capacity);
  if (!isDate(examDate)) return fail(res, 400, 'Sanani tanlang.');
  if (!times.length || times.length > 24 || !times.every(isTime)) return fail(res, 400, 'Kamida bitta soat tanlang.');
  if (!isCapacity(capacity)) return fail(res, 400, "Kompyuterlar soni 1 dan 200 gacha bo'lsin.");
  if (times.some((time) => !bookings.isUpcoming({ exam_date: examDate, start_time: time }))) return fail(res, 400, "Bu vaqt o'tib ketgan.");
  let added = 0;
  for (const time of times) {
    const result = await pool.query(
      "INSERT INTO mock_sessions (exam_date, start_time, capacity, status, created_at) VALUES ($1, $2, $3, 'open', $4) ON CONFLICT DO NOTHING",
      [examDate, time, capacity, bookings.now()]
    );
    added += result.rowCount;
  }
  if (!added) return fail(res, 409, "Bu sana va soat allaqachon qo'yilgan.");
  res.status(201).json({ added });
}));

// PATCH /sessions/:id { status?: 'open'|'closed', capacity? }
router.patch('/sessions/:id', requireSuperAdmin, route(async (req, res) => {
  const session = await bookings.getSession(Number(req.params.id));
  if (!session) return fail(res, 404, 'Bu imtihon topilmadi.');
  if (req.body.capacity !== undefined) {
    const capacity = Number(req.body.capacity);
    if (!isCapacity(capacity)) return fail(res, 400, "Kompyuterlar soni 1 dan 200 gacha bo'lsin.");
    const { rows } = await pool.query("SELECT MAX(seat_number) AS last FROM mock_bookings WHERE session_id = $1 AND status = 'booked'", [session.id]);
    if (Number(rows[0].last || 0) > capacity) return fail(res, 409, `№${rows[0].last} kompyuter band. Avval o'sha joyni bekor qiling.`);
    await pool.query('UPDATE mock_sessions SET capacity = $1 WHERE id = $2', [capacity, session.id]);
  }
  if (req.body.status !== undefined) {
    if (!['open', 'closed'].includes(req.body.status)) return fail(res, 400, "Noto'g'ri holat.");
    await pool.query('UPDATE mock_sessions SET status = $1 WHERE id = $2', [req.body.status, session.id]);
  }
  res.json(await bookings.getSession(session.id));
}));

// Cancels one exam time; people who booked an upcoming one are told in Telegram.
async function cancelSession(session, adminName) {
  // Stop new bookings first, then collect who is affected.
  await pool.query("UPDATE mock_sessions SET status = 'cancelled' WHERE id = $1", [session.id]);
  const people = await sessionPeople(session.id);
  await pool.query("UPDATE mock_bookings SET status = 'cancelled', cancelled_at = $1, cancelled_by = 'admin' WHERE session_id = $2 AND status = 'booked'", [bookings.now(), session.id]);
  if (!people.length || !session.upcoming || !isConfigured()) return 0;
  await startBroadcast({
    audience: `Bekor qilindi: ${bookings.formatDate(session.exam_date)}, ${session.start_time}`,
    text: "Hurmatli {ism}! {sana} kuni soat {soat} dagi IELTS mock imtihoni bekor qilindi. Botdagi «Joy band qilish» tugmasi orqali boshqa vaqtni tanlang.",
    people,
    adminName,
  });
  return people.length;
}

// DELETE /sessions/:id -> cancel one time
router.delete('/sessions/:id', requireSuperAdmin, route(async (req, res) => {
  const session = await bookings.getSession(Number(req.params.id));
  if (!session) return fail(res, 404, 'Bu imtihon topilmadi.');
  res.json({ success: true, notified: await cancelSession(session, req.admin.username) });
}));

// DELETE /days/:date -> cancel every time of one day
router.delete('/days/:date', requireSuperAdmin, route(async (req, res) => {
  const sessions = (await bookings.listSessions()).filter((session) => session.exam_date === req.params.date);
  if (!sessions.length) return fail(res, 404, 'Bu kunda imtihon topilmadi.');
  let notified = 0;
  for (const session of sessions) notified += await cancelSession(session, req.admin.username);
  res.json({ success: true, cancelled: sessions.length, notified });
}));

async function sessionPeople(sessionId) {
  const { rows } = await pool.query(
    `SELECT b.id AS booking_id, b.seat_number, b.created_at AS booked_at, s.exam_date, s.start_time, ${PERSON_COLUMNS}
     FROM mock_bookings b
     JOIN mock_sessions s ON s.id = b.session_id
     JOIN bot_users u ON u.chat_id = b.chat_id
     WHERE b.session_id = $1 AND b.status = 'booked' ORDER BY b.seat_number`,
    [sessionId]
  );
  return rows;
}

// GET /sessions/:id/seats -> booked seats with the person on each
router.get('/sessions/:id/seats', requireAdminAuth, route(async (req, res) => {
  const session = await bookings.getSession(Number(req.params.id));
  if (!session) return fail(res, 404, 'Bu imtihon topilmadi.');
  res.json({ session, bookings: await sessionPeople(session.id) });
}));

// DELETE /bookings/:id -> free one seat and tell the person
router.delete('/bookings/:id', requireSuperAdmin, route(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.id, b.chat_id, s.exam_date, s.start_time FROM mock_bookings b JOIN mock_sessions s ON s.id = b.session_id
     WHERE b.id = $1 AND b.status = 'booked'`, [Number(req.params.id)]
  );
  const booking = rows[0];
  if (!booking || !(await bookings.cancelBooking(booking.id, 'admin'))) return fail(res, 404, 'Bu joy allaqachon bekor qilingan.');
  let notified = false;
  if (bookings.isUpcoming(booking) && isConfigured()) {
    notified = await sendText(booking.chat_id,
      `${bookings.formatDate(booking.exam_date)} kuni soat ${booking.start_time} dagi mock imtihonga band qilgan joyingiz administrator tomonidan bekor qilindi.`)
      .then(() => true, () => false);
  }
  res.json({ success: true, notified });
}));

// GET /people?q= -> everyone who finished registration, with their next booking
router.get('/people', requireAdminAuth, route(async (req, res) => {
  const { rows } = await pool.query(`SELECT ${PERSON_COLUMNS} FROM bot_users u WHERE u.registered_at IS NOT NULL ORDER BY u.registered_at DESC`);
  const { rows: booked } = await pool.query(
    `SELECT b.chat_id, b.seat_number, s.exam_date, s.start_time FROM mock_bookings b JOIN mock_sessions s ON s.id = b.session_id
     WHERE b.status = 'booked' ORDER BY s.exam_date, s.start_time`
  );
  const next = new Map();
  for (const item of booked) if (bookings.isUpcoming(item) && !next.has(item.chat_id)) next.set(item.chat_id, item);
  const people = rows.map((row) => ({ ...row, next_booking: next.get(row.chat_id) || null }));
  res.json(people.filter((person) => matches(person, req.query.q)));
}));

const normalize = (value) => String(value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

function matches(person, query) {
  const words = String(query || '').trim().split(/\s+/).map(normalize).filter(Boolean);
  const haystack = [person.last_name, person.first_name, person.patronymic, person.branch, person.username, person.chat_id,
    person.phone, person.phone_extra, person.telegram_phone].map(normalize).join(' ');
  return words.every((word) => haystack.includes(word));
}

// DELETE /people/:chatId -> one registration with its photos and bookings
router.delete('/people/:chatId', requireSuperAdmin, route(async (req, res) => {
  const result = await pool.query('DELETE FROM bot_users WHERE chat_id = $1', [req.params.chatId]);
  if (!result.rowCount) return fail(res, 404, 'Bu odam topilmadi.');
  res.json({ success: true });
}));

// GET /people/:chatId/photos -> photo ids (the images come from /photos/:id)
router.get('/people/:chatId/photos', requireAdminAuth, route(async (req, res) => {
  const { rows } = await pool.query('SELECT id FROM bot_photos WHERE chat_id = $1 ORDER BY id', [req.params.chatId]);
  res.json(rows.map((row) => row.id));
}));

router.get('/photos/:id', requireAdminAuth, route(async (req, res) => {
  const { rows } = await pool.query('SELECT mime, data FROM bot_photos WHERE id = $1', [Number(req.params.id)]);
  if (!rows[0]) return fail(res, 404, 'Rasm topilmadi.');
  res.set('Content-Type', rows[0].mime);
  res.send(Buffer.from(rows[0].data, 'base64'));
}));

// GET /attempt-matches/:attemptId -> bot registrations that look like this candidate (same phone or same name)
router.get('/attempt-matches/:attemptId', requireAdminAuth, route(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT st.first_name, st.family_name, st.full_name, st.phone FROM attempts a JOIN students st ON st.id = a.student_id WHERE a.id = $1',
    [Number(req.params.attemptId)]
  );
  if (!rows[0]) return fail(res, 404, 'Not found.');
  const tail = (value) => { const digits = String(value || '').replace(/\D/g, ''); return digits.length >= 9 ? digits.slice(-9) : null; };
  const nameKey = (...parts) => parts.flatMap((part) => String(part || '').split(/\s+/)).map(normalize).filter(Boolean).sort().join(' ');
  const phone = tail(rows[0].phone);
  const name = rows[0].first_name && rows[0].family_name ? nameKey(rows[0].first_name, rows[0].family_name) : nameKey(rows[0].full_name);
  const { rows: people } = await pool.query(`SELECT ${PERSON_COLUMNS} FROM bot_users u WHERE u.registered_at IS NOT NULL ORDER BY u.registered_at DESC`);
  res.json(people.filter((person) => (phone && [person.phone, person.telegram_phone].some((value) => tail(value) === phone))
    || nameKey(person.first_name, person.last_name) === name).slice(0, 5));
}));

// Registered people without a seat. Somebody whose exam has already passed is not in this group.
async function unbookedPeople() {
  const { rows } = await pool.query(`SELECT ${PERSON_COLUMNS} FROM bot_users u
    WHERE u.registered_at IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM mock_bookings b WHERE b.chat_id = u.chat_id AND b.status = 'booked')
    ORDER BY u.registered_at`);
  return rows;
}

// GET /audience -> who a message can go to: exams that have not started yet, and people without a seat
router.get('/audience', requireSuperAdmin, route(async (req, res) => {
  const sessions = (await bookings.listSessions()).filter((session) => session.upcoming && session.booked);
  res.json({ sessions, unbooked: (await unbookedPeople()).length });
}));

// POST /messages { session_ids: [1, 2], unbooked: false, text } or { chat_id, text }
router.post('/messages', requireSuperAdmin, route(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) return fail(res, 400, 'Xabar matnini yozing.');
  if (text.length > 3500) return fail(res, 400, 'Xabar juda uzun (3500 belgigacha).');
  if (!isConfigured()) return fail(res, 409, 'Telegram bot hali ulanmagan.');

  const people = [];
  const labels = [];
  if (req.body.chat_id) {
    const { rows } = await pool.query(`SELECT ${PERSON_COLUMNS} FROM bot_users u WHERE u.registered_at IS NOT NULL AND u.chat_id = $1`, [String(req.body.chat_id)]);
    people.push(...rows);
    labels.push(...rows.map((person) => `${person.last_name} ${person.first_name}`));
  } else {
    const wanted = new Set(Array.isArray(req.body.session_ids) ? req.body.session_ids.map(Number) : []);
    // Checked here again: an exam may have started while the window was open.
    for (const session of (await bookings.listSessions()).filter((item) => wanted.has(item.id) && item.upcoming)) {
      people.push(...await sessionPeople(session.id));
      labels.push(`${bookings.formatDate(session.exam_date)}, ${session.start_time}`);
    }
    if (req.body.unbooked === true) {
      people.push(...await unbookedPeople());
      labels.push('Joy band qilmaganlar');
    }
  }
  if (/\{(sana|soat)\}/.test(text) && people.some((person) => !person.exam_date)) {
    return fail(res, 400, "{sana} va {soat} faqat joy band qilganlar uchun ishlaydi. Ularni matndan olib tashlang.");
  }
  if (!people.length) return fail(res, 400, "Tanlanganlar orasida xabar yuboradigan odam yo'q.");
  const id = await startBroadcast({ audience: labels.join('; '), text, people, adminName: req.admin.username });
  res.status(202).json({ id, total: people.length });
}));

const broadcastRow = (row) => ({ ...row, failed_names: JSON.parse(row.failed_names || '[]') });

router.get('/messages', requireAdminAuth, route(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM bot_broadcasts ORDER BY id DESC LIMIT 10');
  res.json(rows.map(broadcastRow));
}));

router.get('/messages/:id', requireAdminAuth, route(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM bot_broadcasts WHERE id = $1', [Number(req.params.id)]);
  if (!rows[0]) return fail(res, 404, 'Xabar topilmadi.');
  res.json(broadcastRow(rows[0]));
}));

router.post('/branches', requireSuperAdmin, route(async (req, res) => {
  const name = String(req.body.name || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2 || name.length > 60) return fail(res, 400, "Filial nomi 2-60 belgi bo'lsin.");
  const result = await pool.query('INSERT INTO bot_branches (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
  if (!result.rowCount) return fail(res, 409, 'Bu filial allaqachon bor.');
  res.status(201).json({ success: true });
}));

router.delete('/branches/:id', requireSuperAdmin, route(async (req, res) => {
  await pool.query('DELETE FROM bot_branches WHERE id = $1', [Number(req.params.id)]);
  res.json({ success: true });
}));

module.exports = router;
