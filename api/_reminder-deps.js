// Dependencies of the reminder routes: database, Telegram, secrets.
// The routes take them as parameters, so tests can replace them with fakes.
import { Redis } from '@upstash/redis';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const LIMITS = {
  codeTtlSec: 600,        // PN-004: 10 minutes
  maxLinksPerList: 5,     // PN-408
  maxListsPerChat: 3,     // PN-408
  maxLinksPerRun: 200,    // PN-408: fits the hosting time limit and the free database quota
  codeRequestsPerListPerHour: 10,
  codeRequestsPerClientPerHour: 20,
  botMessagesPerChatPer10Min: 30,
};

export const KEYS = {
  code: (c) => `rem:code:${c}`,
  used: (c) => `rem:used:${c}`,
  links: 'rem:links',
  rl: (scope, key) => `rem:rl:${scope}:${key}`,
  plants: (id) => `household:${id}:plants`,
};

export function getRedis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export const randomCode = () => randomBytes(24).toString('base64url'); // 192 bits, 32 characters
export const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex');

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export const config = () => ({
  botToken: process.env.TELEGRAM_BOT_TOKEN || '',
  webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET || '',
  cronSecret: process.env.CRON_SECRET || '',
  botUsername: process.env.TELEGRAM_BOT_USERNAME || 'leaflog_reminder_bot',
  appUrl: (process.env.APP_URL || 'https://leaf-log-six.vercel.app').replace(/\/+$/, ''),
});

// Sends a message through the Telegram Bot API (PN-405: the address is fixed, nothing comes from user input).
// Returns { ok: true } or { ok: false, gone: true } when the chat is blocked / does not exist (PN-009).
export async function sendTelegram(botToken, chatId, text, button) {
  if (!botToken) return { ok: false, gone: false };
  const body = { chat_id: chatId, text, disable_web_page_preview: true };
  if (button) body.reply_markup = { inline_keyboard: [[{ text: button.text, url: button.url }]] };
  try {
    const r = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (r.ok) return { ok: true };
    let data = {};
    try { data = await r.json(); } catch (e) { /* ignore */ }
    const desc = String(data.description || '').toLowerCase();
    const gone = r.status === 403 || (r.status === 400 && (desc.includes('chat not found') || desc.includes('user is deactivated')));
    return { ok: false, gone };
  } catch (e) {
    return { ok: false, gone: false };
  }
}

// Counter with a time window (PN-407). Returns true if the request is allowed.
export async function allow(redis, scope, key, max, windowSec) {
  const k = KEYS.rl(scope, key);
  const n = await redis.incr(k);
  if (n === 1) await redis.expire(k, windowSec);
  return n <= max;
}

export function clientIp(req) {
  const h = (req.headers || {})['x-forwarded-for'];
  return String(Array.isArray(h) ? h[0] : (h || 'unknown')).split(',')[0].trim().slice(0, 64) || 'unknown';
}

export const defaultDeps = () => ({
  getRedis,
  send: sendTelegram,
  now: () => new Date(),
  config,
});
