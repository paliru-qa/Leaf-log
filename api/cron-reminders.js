// Daily job (Feature 9): sends reminders. Called by Vercel Cron, see vercel.json.
import { KEYS, LIMITS, safeEqual, defaultDeps } from './_reminder-deps.js';
import { countDue, kyivDate, reminderText, BOT_TEXT } from './_reminder-core.js';

const BATCH = 10;

export function createHandler(deps) {
  return async function handler(req, res) {
    const cfg = deps.config();
    // PN-402: only the scheduler, which knows the secret, may start the job.
    const auth = (req.headers || {}).authorization;
    if (!cfg.cronSecret || typeof auth !== 'string' || !safeEqual(auth, `Bearer ${cfg.cronSecret}`)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const redis = deps.getRedis();
    if (!redis) return res.status(500).json({ error: 'Service is not configured' });

    const today = kyivDate(deps.now());
    const stats = { links: 0, sent: 0, skipped: 0, removed: 0, failed: 0 };
    try {
      const all = Object.entries((await redis.hgetall(KEYS.links)) || {}).filter(([, l]) => l);
      const entries = all.slice(0, LIMITS.maxLinksPerRun); // PN-408
      stats.links = entries.length;
      if (all.length > entries.length) console.warn('reminders: link limit per run reached');

      const plantsCache = new Map(); // one read per list
      const getPlants = async (id) => {
        if (!plantsCache.has(id)) plantsCache.set(id, redis.get(KEYS.plants(id)));
        return plantsCache.get(id);
      };

      for (let i = 0; i < entries.length; i += BATCH) {
        await Promise.all(entries.slice(i, i + BATCH).map(async ([field, link]) => {
          try {
            if (link.lastSent === today) { stats.skipped++; return; } // PN-105
            const { W, F } = countDue(await getPlants(link.id), today);
            const text = reminderText(W, F, link.lang);
            if (!text) { stats.skipped++; return; } // PN-104
            const texts = BOT_TEXT[link.lang] || BOT_TEXT.en;
            const result = await deps.send(cfg.botToken, link.chatId, text, { text: texts.button, url: `${cfg.appUrl}/?id=${link.id}` });
            if (result.ok) {
              await redis.hset(KEYS.links, { [field]: { ...link, lastSent: today } });
              stats.sent++;
            } else if (result.gone) { // PN-009
              for (const [f, l] of all) if (l.chatId === link.chatId) await redis.hdel(KEYS.links, f);
              stats.removed++;
            } else {
              stats.failed++;
            }
          } catch (e) {
            stats.failed++; // one failure does not stop the others (PN-409)
          }
        }));
      }
      return res.status(200).json({ ok: true, ...stats });
    } catch (err) {
      console.error('cron error', err);
      return res.status(500).json({ error: 'Job failed' });
    }
  };
}

export default createHandler(defaultDeps());
