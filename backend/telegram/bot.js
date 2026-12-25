// Telegram bot: registration, then choosing an exam day and time and booking a computer.
const { pool } = require('../db/database');
const { call, downloadFile, isConfigured, escapeHtml: esc, sleep } = require('./api');
const bookings = require('../db/mockBookings');

const { MIN_PHOTOS, MAX_PHOTOS } = bookings;
const BTN = {
  register: "📝 Ro'yxatdan o'tish",
  book: '📅 Joy band qilish',
  mine: '🎫 Mening joyim',
  profile: "👤 Ma'lumotlarim",
  back: '⬅️ Orqaga',
  contact: '📱 Telegram raqamimni yuborish',
  photosDone: '✅ Rasmlar tayyor',
};

const status = { running: false, username: null, error: null };

const send = (chatId, text, replyMarkup) => call('sendMessage', {
  chat_id: chatId, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
});
const keyboard = (rows) => ({ keyboard: rows, resize_keyboard: true });
const inline = (rows) => ({ inline_keyboard: rows });
const MENU = keyboard([[{ text: BTN.book }], [{ text: BTN.mine }, { text: BTN.profile }]]);
const WITH_BACK = keyboard([[{ text: BTN.back }]]);

// ---------- Input checks ----------
function parseName(text) {
  const value = text.replace(/\s+/g, ' ').trim();
  return /^\p{L}[\p{L}\s'ʻʼ‘’`-]{1,39}$/u.test(value) ? value : null;
}

function parseAge(text) {
  const value = /^\d{1,2}$/.test(text.trim()) ? Number(text) : 0;
  return value >= 6 && value <= 90 ? value : null;
}

function parsePhone(text) {
  if (!/^[+\d\s()-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith('998')) return `+${digits}`;
  // Foreign numbers must be written with their country code.
  if (text.trim().startsWith('+') && !digits.startsWith('998') && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

// ---------- Registration steps, in order ----------
const PHONE_HINT = "Raqam noto'g'ri. Shunday yozing: <b>90 123 45 67</b>";
const STEPS = [
  { state: 'first_name', ask: '1️⃣ <b>Ismingizni</b> yozing.\n\nMasalan: Aziz', parse: parseName, invalid: 'Ismni faqat harflar bilan yozing. Masalan: Aziz' },
  { state: 'last_name', ask: '2️⃣ <b>Familiyangizni</b> yozing.\n\nMasalan: Karimov', parse: parseName, invalid: 'Familiyani faqat harflar bilan yozing. Masalan: Karimov' },
  { state: 'patronymic', ask: "3️⃣ <b>Otangizning ismini</b> (otchestvo) yozing.\n\nMasalan: Anvar o'g'li", parse: parseName, invalid: "Faqat harflar bilan yozing. Masalan: Anvar o'g'li" },
  { state: 'age', ask: '4️⃣ <b>Yoshingizni</b> raqam bilan yozing.\n\nMasalan: 17', parse: parseAge, invalid: 'Yoshingizni raqam bilan yozing. Masalan: 17' },
  { state: 'branch', ask: '5️⃣ Qaysi <b>filialdan</b> kelyapsiz?' },
  { state: 'phone', ask: "6️⃣ <b>O'zingizning telefon raqamingizni</b> yozing.\n\nMasalan: 90 123 45 67", parse: parsePhone, invalid: PHONE_HINT },
  { state: 'phone_extra', ask: "7️⃣ <b>Qo'shimcha telefon raqam</b> yozing (ota-onangiz yoki yaqiningizniki).\n\nMasalan: 91 765 43 21", parse: parsePhone, invalid: PHONE_HINT },
  { state: 'telegram_phone', ask: '8️⃣ Endi <b>Telegram raqamingizni</b> yuboring.\n\nYozish shart emas, pastdagi tugmani bosing 👇' },
  { state: 'photos', ask: `9️⃣ Sertifikat uchun <b>${MIN_PHOTOS}-${MAX_PHOTOS} ta rasmingizni</b> yuboring.\n\nYuzingiz aniq ko'rinsin, orqa fon oddiy va yorug' bo'lsin.` },
];
const stepIndex = (state) => STEPS.findIndex((step) => step.state === state);

async function setField(chatId, column, value) {
  // Column names come only from STEPS above, never from the user.
  await pool.query(`UPDATE bot_users SET ${column} = $1 WHERE chat_id = $2`, [value, chatId]);
}

async function branchNames() {
  const { rows } = await pool.query('SELECT id, name FROM bot_branches ORDER BY id');
  return rows;
}

async function photoCount(chatId) {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM bot_photos WHERE chat_id = $1', [chatId]);
  return Number(rows[0].count);
}

async function askStep(chatId, state) {
  const step = STEPS[stepIndex(state)];
  let markup = stepIndex(state) === 0 ? { remove_keyboard: true } : WITH_BACK;
  let text = step.ask;
  if (state === 'telegram_phone') {
    markup = keyboard([[{ text: BTN.contact, request_contact: true }], [{ text: BTN.back }]]);
  }
  if (state === 'branch') {
    const branches = await branchNames();
    if (branches.length) {
      await send(chatId, text, WITH_BACK);
      await send(chatId, 'Filialni tanlang 👇', inline(branches.map((branch) => [{ text: branch.name, callback_data: `branch:${branch.id}` }])));
      return;
    }
    text += '\n\nFilial nomini yozing.';
  }
  await send(chatId, text, markup);
}

async function goToStep(chatId, state) {
  // New photos replace the old set only when the person actually reaches this step.
  if (state === 'photos') await pool.query('DELETE FROM bot_photos WHERE chat_id = $1', [chatId]);
  await setField(chatId, 'state', state);
  await askStep(chatId, state);
}

const nextStep = (chatId, state) => goToStep(chatId, STEPS[stepIndex(state) + 1].state);

function profileText(user) {
  return [
    `👤 <b>${esc(user.last_name)} ${esc(user.first_name)} ${esc(user.patronymic)}</b>`,
    `Yosh: ${user.age}`,
    `Filial: ${esc(user.branch)}`,
    `Telefon: ${esc(user.phone)}`,
    `Qo'shimcha: ${esc(user.phone_extra)}`,
    `Telegram raqam: ${esc(user.telegram_phone)}`,
  ].join('\n');
}

async function finishRegistration(chatId) {
  // The state condition makes a double tap on the button harmless.
  const done = await pool.query(
    "UPDATE bot_users SET state = 'ready', registered_at = COALESCE(registered_at, $1) WHERE chat_id = $2 AND state = 'photos'",
    [bookings.now(), chatId]
  );
  if (!done.rowCount) return;
  const user = await getUser(chatId);
  await send(chatId, `✅ Ro'yxatdan o'tdingiz!\n\n${profileText(user)}`, MENU);
  await showDates(chatId);
}

// ---------- Photos ----------
const photoPrompts = new Map();

// Albums arrive as separate messages, so answer once after the last one.
function schedulePhotoPrompt(chatId) {
  clearTimeout(photoPrompts.get(chatId));
  photoPrompts.set(chatId, setTimeout(async () => {
    photoPrompts.delete(chatId);
    try {
      const count = await photoCount(chatId);
      if (count >= MAX_PHOTOS) return await finishRegistration(chatId);
      if ((await getUser(chatId))?.state !== 'photos') return;
      if (count >= MIN_PHOTOS) {
        await send(chatId, `✅ ${count} ta rasm qabul qilindi. Yana ${MAX_PHOTOS - count} ta yuborishingiz yoki tugatishingiz mumkin.`,
          keyboard([[{ text: BTN.photosDone }], [{ text: BTN.back }]]));
      } else {
        await send(chatId, `📷 ${count} ta rasm qabul qilindi. Yana kamida ${MIN_PHOTOS - count} ta rasm yuboring.`, WITH_BACK);
      }
    } catch (err) {
      console.error('Telegram photo prompt failed:', err.message);
    }
  }, 1200));
}

async function savePhoto(chatId, sizes) {
  if (await photoCount(chatId) < MAX_PHOTOS) {
    // Sizes go from small to large; about 800px is plenty for the certificate and keeps the database small.
    const size = [...sizes].reverse().find((item) => Math.max(item.width, item.height) <= 800) || sizes[0];
    const buffer = await downloadFile(size.file_id);
    await pool.query(
      `INSERT INTO bot_photos (chat_id, file_unique_id, mime, data, created_at)
       VALUES ($1, $2, 'image/jpeg', $3, $4) ON CONFLICT DO NOTHING`,
      [chatId, size.file_unique_id, buffer.toString('base64'), bookings.now()]
    );
  }
  schedulePhotoPrompt(chatId);
}

// ---------- Booking ----------
const slotText = (session) => `📅 <b>${bookings.formatDate(session.exam_date)}</b>\n🕐 <b>soat ${session.start_time}</b>`;

function bookingText(booking) {
  return `${slotText(booking)}\n💻 Kompyuter: <b>№${booking.seat_number}</b>\n\n`
    + `⏰ Test boshlanishidan 30 daqiqa oldin, <b>soat ${bookings.arrivalTime(booking.start_time)}</b> da yetib keling.`;
}

async function showBooking(chatId, booking, title = '🎫 Sizning joyingiz') {
  await send(chatId, `${title}\n\n${bookingText(booking)}`, inline([[{ text: '❌ Joyni bekor qilish', callback_data: `drop:${booking.id}` }]]));
}

// With messageId the existing message is redrawn, otherwise a new one is sent.
async function show(chatId, messageId, text, rows) {
  if (!messageId) return send(chatId, text, rows ? inline(rows) : undefined);
  try {
    return await call('editMessageText', { chat_id: chatId, message_id: messageId, text, parse_mode: 'HTML', reply_markup: inline(rows || []) });
  } catch (err) {
    if (/not modified/i.test(err.message)) return null;
    throw err;
  }
}

async function showDates(chatId, messageId) {
  const booking = await bookings.upcomingBooking(chatId);
  if (booking) return showBooking(chatId, booking, "Sizda band qilingan joy bor. Boshqa kunni tanlash uchun avval uni bekor qiling.");
  const days = new Map();
  for (const session of await bookings.bookableSessions()) {
    days.set(session.exam_date, (days.get(session.exam_date) || 0) + session.free);
  }
  if (!days.size) return show(chatId, messageId, "Hozircha mock imtihon kunlari qo'yilmagan. Birozdan keyin yana tekshirib ko'ring.");
  const rows = [...days].map(([date, free]) => [{
    text: `${bookings.formatDate(date)} · ${free ? `${free} ta bo'sh` : "joy yo'q"}`, callback_data: `date:${date}`,
  }]);
  return show(chatId, messageId, '📅 Imtihon <b>kunini</b> tanlang:', rows);
}

async function showTimes(chatId, messageId, date) {
  const sessions = (await bookings.bookableSessions()).filter((session) => session.exam_date === date);
  if (!sessions.length) return showDates(chatId, messageId);
  const rows = sessions.map((session) => [{
    text: `${session.start_time} · ${session.free ? `${session.free} ta bo'sh` : "joy yo'q"}`, callback_data: `time:${session.id}`,
  }]);
  rows.push([{ text: '⬅️ Boshqa kun', callback_data: 'dates' }]);
  return show(chatId, messageId, `📅 <b>${bookings.formatDate(date)}</b>\n\n🕐 <b>Soatni</b> tanlang:`, rows);
}

async function handleBookingButton(user, messageId, action, value) {
  const chatId = user.chat_id;
  if (action === 'dates') return showDates(chatId, messageId);
  if (action === 'date') return showTimes(chatId, messageId, value);

  if (action === 'time') {
    const session = await bookings.getSession(Number(value));
    if (!session || session.status !== 'open' || !session.upcoming) return showDates(chatId, messageId);
    if (!session.free) return 'Bu soatda joy qolmagan. Boshqa soatni tanlang.';
    return show(chatId, messageId,
      `${slotText(session)}\n\n💻 Jami: ${session.capacity} ta kompyuter\n🔴 Band: <b>${session.booked} ta</b>\n🟢 Bo'sh: <b>${session.free} ta</b>\n\nJoy band qilasizmi?`,
      [[{ text: '✅ Band qilish', callback_data: `book:${session.id}` }], [{ text: '❌ Bekor qilish', callback_data: `date:${session.exam_date}` }]]);
  }

  if (action === 'book') {
    const result = await bookings.bookSeat(Number(value), chatId);
    if (result.booking && !result.error) return show(chatId, messageId, `✅ <b>Joyingiz band qilindi!</b>\n\n${bookingText(result.booking)}`);
    if (result.error === 'already') return showBooking(chatId, result.booking, 'Sizda band qilingan joy bor');
    await showDates(chatId, messageId);
    return result.error === 'full' ? 'Afsuski, oxirgi joy hozirgina band qilindi. Boshqa vaqtni tanlang.' : 'Bu vaqt yopilgan. Boshqa vaqtni tanlang.';
  }

  if (action === 'drop') {
    return show(chatId, messageId, 'Joyingizni bekor qilasizmi? Uni boshqa odam band qilishi mumkin.',
      [[{ text: 'Ha, bekor qilish', callback_data: `dropyes:${value}` }], [{ text: "Yo'q, joyim qolsin", callback_data: 'keep' }]]);
  }
  if (action === 'dropyes') {
    const current = await bookings.upcomingBooking(chatId);
    if (current && current.id === Number(value) && await bookings.cancelBooking(current.id, 'user', chatId)) {
      return show(chatId, messageId, '❌ Joyingiz bekor qilindi.', [[{ text: '📅 Boshqa vaqtni tanlash', callback_data: 'dates' }]]);
    }
    return show(chatId, messageId, 'Bu joy endi faol emas.');
  }
  if (action === 'keep') {
    const booking = await bookings.upcomingBooking(chatId);
    if (!booking) return show(chatId, messageId, "Sizda faol joy yo'q.");
    return show(chatId, messageId, `🎫 Sizning joyingiz\n\n${bookingText(booking)}`, [[{ text: '❌ Joyni bekor qilish', callback_data: `drop:${booking.id}` }]]);
  }
  return null;
}

// ---------- Updates ----------
async function getUser(chatId) {
  const { rows } = await pool.query('SELECT * FROM bot_users WHERE chat_id = $1', [chatId]);
  return rows[0] || null;
}

// The username can change, so it is refreshed on every message.
async function touchUser(from) {
  const chatId = String(from.id);
  await pool.query(
    'INSERT INTO bot_users (chat_id, username, created_at) VALUES ($1, $2, $3) ON CONFLICT (chat_id) DO UPDATE SET username = excluded.username',
    [chatId, from.username || null, bookings.now()]
  );
  return getUser(chatId);
}

async function handleMessage(message) {
  const user = await touchUser(message.from);
  const chatId = user.chat_id;
  const text = String(message.text || '').trim();
  const index = stepIndex(user.state);

  if (user.state === 'new' || (text.startsWith('/start') && index === -1)) {
    if (user.state === 'ready') {
      return send(chatId, `Xush kelibsiz, ${esc(user.first_name)}! Quyidagi tugmalardan birini tanlang.`, MENU);
    }
    if (text === BTN.register) return goToStep(chatId, STEPS[0].state);
    return send(chatId,
      "Assalomu alaykum! 👋\n\nBu <b>AL-AZIZ Academy</b> IELTS mock imtihoniga joy band qilish boti.\n\nBoshlash uchun pastdagi tugmani bosing 👇",
      keyboard([[{ text: BTN.register }]]));
  }

  // ----- Registration in progress -----
  if (index !== -1) {
    const step = STEPS[index];
    if (text.startsWith('/')) return askStep(chatId, step.state);
    if (text === BTN.back) return index > 0 ? goToStep(chatId, STEPS[index - 1].state) : askStep(chatId, step.state);

    if (step.state === 'photos') {
      if (message.photo) return savePhoto(chatId, message.photo);
      if (message.document) return send(chatId, 'Rasmni fayl qilib emas, oddiy <b>rasm (foto)</b> qilib yuboring.');
      if (text === BTN.photosDone && await photoCount(chatId) >= MIN_PHOTOS) return finishRegistration(chatId);
      return schedulePhotoPrompt(chatId);
    }
    if (step.state === 'telegram_phone') {
      if (!message.contact) return send(chatId, "Raqamni qo'lda yozmang, pastdagi <b>«Telegram raqamimni yuborish»</b> tugmasini bosing 👇",
        keyboard([[{ text: BTN.contact, request_contact: true }], [{ text: BTN.back }]]));
      if (String(message.contact.user_id || '') !== chatId) return send(chatId, "Bu boshqa odamning raqami. Tugmani bosib, o'zingizning raqamingizni yuboring.");
      await setField(chatId, 'telegram_phone', `+${String(message.contact.phone_number).replace(/\D/g, '')}`);
      return nextStep(chatId, step.state);
    }
    if (step.state === 'branch') {
      if ((await branchNames()).length) return askStep(chatId, 'branch');
      const branch = text.replace(/\s+/g, ' ').slice(0, 60);
      if (branch.length < 2) return askStep(chatId, 'branch');
      await setField(chatId, 'branch', branch);
      return nextStep(chatId, step.state);
    }
    const value = step.parse(text);
    if (value == null) return send(chatId, step.invalid);
    if (step.state === 'phone_extra' && value === user.phone) return send(chatId, "Bu o'zingizning raqamingiz. Boshqa, qo'shimcha raqam yozing.");
    await setField(chatId, step.state, value);
    return nextStep(chatId, step.state);
  }

  // ----- Registered -----
  if (text === BTN.book) return showDates(chatId);
  if (text === BTN.mine) {
    const booking = await bookings.upcomingBooking(chatId);
    return booking ? showBooking(chatId, booking) : send(chatId, "Sizda band qilingan joy yo'q. «Joy band qilish» tugmasini bosing.", MENU);
  }
  if (text === BTN.profile) return send(chatId, profileText(user), inline([[{ text: '✏️ Qaytadan kiritish', callback_data: 'edit' }]]));
  return send(chatId, 'Quyidagi tugmalardan birini tanlang 👇', MENU);
}

async function handleCallback(query) {
  let alert = null;
  try {
    const user = await touchUser(query.from);
    const [action, value = ''] = String(query.data || '').split(/:(.*)/s);
    if (action === 'branch') {
      if (user.state === 'branch') {
        const branch = (await branchNames()).find((item) => item.id === Number(value));
        if (!branch) await askStep(user.chat_id, 'branch');
        else {
          await setField(user.chat_id, 'branch', branch.name);
          await show(user.chat_id, query.message?.message_id, `Filial: <b>${esc(branch.name)}</b> ✅`);
          await nextStep(user.chat_id, 'branch');
        }
      }
    } else if (user.state !== 'ready') {
      alert = "Avval ro'yxatdan o'tishni tugating.";
    } else if (action === 'edit') {
      await goToStep(user.chat_id, STEPS[0].state);
    } else {
      const result = await handleBookingButton(user, query.message?.message_id, action, value);
      if (typeof result === 'string') alert = result;
    }
  } finally {
    // Always answer, otherwise the button keeps spinning on the phone.
    await call('answerCallbackQuery', { callback_query_id: query.id, ...(alert ? { text: alert, show_alert: true } : {}) }).catch(() => {});
  }
}

async function handleUpdate(update) {
  try {
    if (update.callback_query) await handleCallback(update.callback_query);
    else if (update.message?.chat?.type === 'private') await handleMessage(update.message);
  } catch (err) {
    console.error('Telegram update failed:', err.message);
    const chatId = update.callback_query?.from?.id || update.message?.from?.id;
    if (chatId && err.status !== 403) await send(chatId, "Xatolik yuz berdi. Iltimos, yana bir marta urinib ko'ring.").catch(() => {});
  }
}

// Different people are served in parallel; one person's messages stay in order.
async function handleBatch(updates) {
  const byChat = new Map();
  for (const update of updates) {
    const chatId = update.callback_query?.from?.id || update.message?.from?.id || 0;
    byChat.set(chatId, [...(byChat.get(chatId) || []), update]);
  }
  await Promise.all([...byChat.values()].map(async (list) => {
    for (const update of list) await handleUpdate(update);
  }));
}

let stopController = null;

async function startBot() {
  if (!isConfigured()) {
    status.error = 'TELEGRAM_BOT_TOKEN is not set';
    console.warn('TELEGRAM_BOT_TOKEN is not set: the Telegram booking bot is off.');
    return;
  }
  stopController = new AbortController();
  const { signal } = stopController;
  let offset = 0;
  while (!signal.aborted) {
    try {
      if (!status.username) {
        const me = await call('getMe');
        await call('deleteWebhook');
        status.username = me.username;
        console.log(`Telegram bot connected: @${me.username}`);
      }
      const updates = await call('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, { timeoutMs: 40000, signal });
      status.running = true;
      status.error = null;
      if (updates.length) {
        await handleBatch(updates);
        offset = updates[updates.length - 1].update_id + 1;
      }
    } catch (err) {
      if (signal.aborted) break;
      status.running = false;
      status.error = err.message;
      console.error('Telegram polling error:', err.message);
      await sleep(err.status === 401 || err.status === 404 ? 60000 : 4000);
    }
  }
  // Confirm what was handled, so the next deploy does not process it twice.
  if (offset) await call('getUpdates', { offset, limit: 1, timeout: 0 }, { timeoutMs: 4000 }).catch(() => {});
}

function stopBot() {
  stopController?.abort();
}

module.exports = { startBot, stopBot, status };
