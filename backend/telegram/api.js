// Minimal Telegram Bot API client. The token comes only from TELEGRAM_BOT_TOKEN and is never logged.
const API_BASE = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/$/, '');

const token = () => String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
const isConfigured = () => Boolean(token());
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class TelegramError extends Error {
  constructor(method, status, description, retryAfter) {
    super(`Telegram ${method}: ${description || status}`);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function call(method, params = {}, { timeoutMs = 20000, signal } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    const timeout = AbortSignal.timeout(timeoutMs);
    const response = await fetch(`${API_BASE}/bot${token()}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    const body = await response.json().catch(() => ({}));
    if (body.ok) return body.result;
    const retryAfter = body.parameters?.retry_after;
    // Too many messages at once: Telegram says how long to wait.
    if (response.status === 429 && attempt < 4) {
      await sleep((Number(retryAfter) || 1) * 1000 + 100);
      continue;
    }
    throw new TelegramError(method, response.status, body.description, retryAfter);
  }
}

async function downloadFile(fileId) {
  const file = await call('getFile', { file_id: fileId });
  const response = await fetch(`${API_BASE}/file/bot${token()}/${file.file_path}`, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new TelegramError('download', response.status);
  return Buffer.from(await response.arrayBuffer());
}

const escapeHtml = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

module.exports = { call, downloadFile, isConfigured, escapeHtml, sleep };
