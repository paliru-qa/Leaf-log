// Telegram bot webhook (Feature 9). Telegram sends every message to the bot here.
import { parseBody, bodyTooLarge, isValidId, isValidCode } from './_validate.js';
import { BOT_TEXT, HELP_TEXT } from './_reminder-core.js';
import { KEYS, LIMITS, allow, safeEqual, defaultDeps } from './_reminder-deps.js';

const START_RE = /^\/start(?:@\w+)?(?:\s+(\S+))?\s*$/i;
const STOP_RE = /^\/stop(?:@\w+)?\s*$/i;

export function createHandler(deps) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', ['POST']);
      return res.status(405).json({ error: 'Method not allowed' });
    }
    const cfg = deps.config();

    // PN-401: only Telegram, which knows the secret, may call this route.
    const got = (req.headers || {})['x-telegram-bot-api-secret-token'];
    if (!cfg.webhookSecret || typeof got !== 'string' || !safeEqual(got, cfg.webhookSecret)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const update = parseBody(req.body);
    if (!update || bodyTooLarge(req, update)) return res.status(200).json({ ok: true }); // nothing to do; no retries wanted

    const msg = update.message;
    const chatId = msg && msg.chat && msg.chat.id;
    // Private chats only (AC-PN-16)
    if (!msg || !msg.chat || msg.chat.type !== 'private' || typeof chatId !== 'number') return res.status(200).json({ ok: true });
    const text = typeof msg.text === 'string' ? msg.text.slice(0, 200) : '';
    const userLang = msg.from && typeof msg.from.language_code === 'string' && msg.from.language_code.startsWith('uk') ? 'uk' : 'en';

    const redis = deps.getRedis();
    if (!redis) return res.status(200).json({ ok: true });
    const reply = (t, button) => deps.send(cfg.botToken, chatId, t, button);

    try {
      // PN-407: limit on messages from one chat
      if (!(await allow(redis, 'chat', String(chatId), LIMITS.botMessagesPerChatPer10Min, 600))) {
        return res.status(200).json({ ok: true });
      }

      const links = (await redis.hgetall(KEYS.links)) || {};
      const mine = Object.entries(links).filter(([, l]) => l && l.chatId === chatId);

      if (STOP_RE.test(text)) {
        if (mine.length === 0) { await reply(BOT_TEXT[userLang].off); return res.status(200).json({ ok: true }); }
        const lang = mine[0][1].lang || userLang;
        for (const [field] of mine) await redis.hdel(KEYS.links, field);
        await reply(BOT_TEXT[lang].off);
        return res.status(200).json({ ok: true });
      }

      const m = START_RE.exec(text);
      if (m && m[1]) {
        const code = m[1];
        const record = isValidCode(code) ? await redis.get(KEYS.code(code)) : null;
        if (!record || !isValidId(record.id)) { await reply(BOT_TEXT[userLang].expired); return res.status(200).json({ ok: true }); }
        const lang = record.lang === 'uk' ? 'uk' : 'en';
        const field = `${chatId}:${record.id}`;

        if (!links[field]) { // PN-010: no duplicate Link for the same chat and list
          const forList = Object.values(links).filter((l) => l && l.id === record.id).length;
          if (forList >= LIMITS.maxLinksPerList || mine.length >= LIMITS.maxListsPerChat) {
            await reply(BOT_TEXT[lang].limit);
            return res.status(200).json({ ok: true });
          }
          // PN-301: only what is needed; no Telegram name, username or phone number
          await redis.hset(KEYS.links, { [field]: { chatId, id: record.id, lang, created: deps.now().toISOString().slice(0, 10), lastSent: null, tokenHash: record.tokenHash } });
        }
        await redis.del(KEYS.code(code)); // single use
        await redis.set(KEYS.used(code), 1, { ex: LIMITS.codeTtlSec });
        await reply(BOT_TEXT[lang].done);
        return res.status(200).json({ ok: true });
      }

      await reply(HELP_TEXT); // /start without a code, /help and any other text (PN-008)
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('webhook error', err);
      return res.status(200).json({ ok: true }); // no details to Telegram, no endless retries
    }
  };
}

export default createHandler(defaultDeps());
