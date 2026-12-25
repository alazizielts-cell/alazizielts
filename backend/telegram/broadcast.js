// Messages from the platform to people who registered in the bot.
const { pool } = require('../db/database');
const { call, sleep } = require('./api');
const { formatDate, now } = require('../db/mockBookings');

function fillTemplate(text, person) {
  return text
    .replaceAll('{ism}', person.first_name || '')
    .replaceAll('{sana}', person.exam_date ? formatDate(person.exam_date) : '')
    .replaceAll('{soat}', person.start_time || '');
}

const sendText = (chatId, text) => call('sendMessage', { chat_id: chatId, text });

// Creates the record and sends in the background; the page polls the record for progress.
async function startBroadcast({ audience, text, people, adminName }) {
  const { rows } = await pool.query(
    'INSERT INTO bot_broadcasts (audience, message, total, created_by, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [audience, text, people.length, adminName, now()]
  );
  const { id } = rows[0];
  run(id, text, people).catch(async (err) => {
    console.error('Broadcast failed:', err.message);
    await pool.query("UPDATE bot_broadcasts SET status = 'interrupted' WHERE id = $1", [id]).catch(() => {});
  });
  return id;
}

async function run(id, text, people) {
  let sent = 0;
  const failed = [];
  for (const person of people) {
    try {
      await sendText(person.chat_id, fillTemplate(text, person));
      sent += 1;
    } catch (err) {
      console.error('Broadcast message failed:', err.message);
      failed.push(`${person.last_name} ${person.first_name}`);
    }
    await pool.query('UPDATE bot_broadcasts SET sent = $1, failed_names = $2 WHERE id = $3', [sent, JSON.stringify(failed), id]);
    await sleep(50); // Telegram allows about 30 messages a second.
  }
  await pool.query("UPDATE bot_broadcasts SET status = 'done' WHERE id = $1", [id]);
}

module.exports = { startBroadcast, sendText };
