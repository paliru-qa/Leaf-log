// Browser-facing routes of the Telegram reminder (Feature 9).
//   POST /api/reminders {action:'request-code', id, lang}  -> {code, token, botUrl}
//   GET  /api/reminders?code=...                           -> {status: 'pending' | 'linked' | 'expired'}
//   POST /api/reminders {action:'off', id, token}          -> {ok: true}
import { isValidId, isValidCode, isValidToken, isValidLang, parseBody, bodyTooLarge } from './_validate.js';
import { BOT_TEXT } from './_reminder-core.js';
import { KEYS, LIMITS, allow, clientIp, randomCode, sha256, safeEqual, defaultDeps } from './_reminder-deps.js';

export function createHandler(deps) {
  return async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: 'Method not allowed' });
    }
    const cfg = deps.config();

    let body = null;
    if (req.method === 'POST') {
      body = parseBody(req.body);
      if (!body) return res.status(400).json({ error: 'Invalid request body' });
      if (bodyTooLarge(req, body)) return res.status(413).json({ error: 'Request is too large' });
    }

    // Validate before touching the database (PN-406).
    if (req.method === 'GET') {
      const code = (req.query || {}).code;
      if (!isValidCode(code)) return res.status(400).json({ error: 'Invalid code' });
    } else if (body.action === 'request-code') {
      if (!isValidId(body.id) || !isValidLang(body.lang)) return res.status(400).json({ error: 'Invalid request' });
    } else if (body.action === 'off') {
      if (!isValidId(body.id) || !isValidToken(body.token)) return res.status(400).json({ error: 'Invalid request' });
    } else {
      return res.status(400).json({ error: 'Invalid request' });
    }

    const redis = deps.getRedis();
    if (!redis) return res.status(500).json({ error: 'Service is not configured' });

    try {
      if (req.method === 'GET') {
        const code = req.query.code;
        if (await redis.get(KEYS.used(code))) return res.status(200).json({ status: 'linked' });
        if (await redis.get(KEYS.code(code))) return res.status(200).json({ status: 'pending' });
        return res.status(200).json({ status: 'expired' });
      }

      if (body.action === 'request-code') {
        // Rate limits (PN-407)
        const okList = await allow(redis, 'list', body.id, LIMITS.codeRequestsPerListPerHour, 3600);
        const okClient = await allow(redis, 'client', clientIp(req), LIMITS.codeRequestsPerClientPerHour, 3600);
        if (!okList || !okClient) return res.status(429).json({ error: 'Too many requests, try again later' });

        // The list must exist (PN-406)
        const plants = await redis.get(KEYS.plants(body.id));
        if (plants === null || plants === undefined) return res.status(404).json({ error: 'List not found' });

        // Limit of links per list (PN-408)
        const links = (await redis.hgetall(KEYS.links)) || {};
        const forList = Object.values(links).filter((l) => l && l.id === body.id).length;
        if (forList >= LIMITS.maxLinksPerList) return res.status(409).json({ error: 'Too many reminders for this list' });

        const code = randomCode();
        const token = randomCode();
        await redis.set(KEYS.code(code), { id: body.id, lang: body.lang, tokenHash: sha256(token) }, { ex: LIMITS.codeTtlSec });
        return res.status(200).json({ code, token, botUrl: `https://t.me/${cfg.botUsername}?start=${code}` });
      }

      // action === 'off' (PN-007, PN-403): only the browser that holds the token can do this.
      const links = (await redis.hgetall(KEYS.links)) || {};
      const hash = sha256(body.token);
      const found = Object.entries(links).find(([, l]) => l && l.id === body.id && safeEqual(l.tokenHash || '', hash));
      if (!found) return res.status(403).json({ error: 'Not allowed' });
      const [field, link] = found;
      await redis.hdel(KEYS.links, field);
      const texts = BOT_TEXT[link.lang] || BOT_TEXT.en;
      await deps.send(cfg.botToken, link.chatId, texts.off);
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('reminders error', err);
      return res.status(500).json({ error: 'Storage error' });
    }
  };
}

export default createHandler(defaultDeps());
