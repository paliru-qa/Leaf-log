// Browser caching for GET /api/photo: the photo of a plant is big (up to ~250 000 characters) and rarely changes.
// The file name starts with "_", so Vercel does not publish it as a route.
import { createHash } from 'node:crypto';

// Fresh for 60 s without any request; after that the browser asks with If-None-Match and gets a tiny 304 if nothing changed.
// "private": shared caches (CDN) must not keep photos of a private list.
export const PHOTO_CACHE_CONTROL = 'private, max-age=60, must-revalidate';

export function etagOf(value) {
  const hash = createHash('sha1').update(JSON.stringify(value ?? null)).digest('base64url');
  return `"${hash}"`;
}

/** Sets Cache-Control and ETag. Returns true (and answers 304 with no body) when the browser already has this version. */
export function applyPhotoCache(req, res, stored) {
  const etag = etagOf(stored);
  res.setHeader('Cache-Control', PHOTO_CACHE_CONTROL);
  res.setHeader('ETag', etag);
  const sent = String((req.headers && req.headers['if-none-match']) || '');
  if (sent && sent.split(',').map((s) => s.trim().replace(/^W\//, '')).includes(etag)) {
    res.status(304).end();
    return true;
  }
  return false;
}
