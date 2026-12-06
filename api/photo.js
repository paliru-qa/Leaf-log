import { Redis } from '@upstash/redis';
import { applyPhotoCache } from './_http-cache.js';
import { isValidId, isValidPlantId, parseBody, validatePhoto } from './_validate.js';

function getRedis() {
  const url =
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.REDIS_URL;
  const token =
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export default async function handler(req, res) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', ['GET', 'POST', 'DELETE']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Validate the input first, before touching the database.
  let id, plantId, photo;
  if (req.method === 'POST') {
    const body = parseBody(req.body);
    if (!body) return res.status(400).json({ error: 'Invalid request body' });
    ({ id, plantId, photo } = body);
  } else {
    ({ id, plantId } = req.query || {});
  }
  if (!id || !plantId) return res.status(400).json({ error: 'Missing id or plantId' });
  if (!isValidId(id) || !isValidPlantId(plantId)) return res.status(400).json({ error: 'Invalid id or plantId' });
  if (req.method === 'POST') {
    const problem = validatePhoto(photo);
    if (problem) return res.status(problem.includes('large') ? 413 : 400).json({ error: problem });
  }

  const redis = getRedis();
  if (!redis) {
    return res.status(500).json({
      error: 'Не знайдено змінні середовища для Upstash Redis (перевір Project Settings → Environment Variables у Vercel).'
    });
  }

  const key = `household:${id}:photo:${plantId}`;
  try {
    if (req.method === 'GET') {
      const stored = await redis.get(key);
      if (applyPhotoCache(req, res, stored || null)) return;
      return res.status(200).json({ photo: stored || null });
    }
    if (req.method === 'POST' && photo) {
      await redis.set(key, photo);
    } else {
      await redis.del(key);
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Redis photo error', err);
    return res.status(500).json({ error: 'Storage error' });
  }
}
