import { Redis } from '@upstash/redis';
import { isValidId, parseBody, validatePlants } from './_validate.js';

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
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.method === 'POST' ? parseBody(req.body) : null;
  if (req.method === 'POST' && !body) return res.status(400).json({ error: 'Invalid request body' });

  const id = req.method === 'GET' ? (req.query || {}).id : body.id;
  if (!id) return res.status(400).json({ error: 'Missing id' });
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });

  if (req.method === 'POST') {
    const problem = validatePlants(body.plants === undefined ? [] : body.plants);
    if (problem) return res.status(problem.includes('large') ? 413 : 400).json({ error: problem });
  }

  const redis = getRedis();
  if (!redis) {
    return res.status(500).json({
      error: 'Не знайдено змінні середовища для Upstash Redis (перевір Project Settings → Environment Variables у Vercel).'
    });
  }

  const key = `household:${id}:plants`;

  try {
    if (req.method === 'GET') {
      const plants = await redis.get(key);
      return res.status(200).json({ plants: plants || [] });
    }

    await redis.set(key, body.plants === undefined ? [] : body.plants);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Redis plants error', err);
    return res.status(500).json({ error: 'Storage error' });
  }
}
