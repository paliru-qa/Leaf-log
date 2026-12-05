// Shared server-side input validation for the API routes (SEC-006).
// The file name starts with "_", so Vercel does not publish it as a route.

export const LIMITS = {
  idMin: 6,
  idMax: 64,
  maxPlants: 200,
  maxPlantBytes: 20000,      // one plant record without photos, as JSON
  maxPlantsBytes: 1000000,   // all plants of one list, as JSON
  maxPhotos: 20,             // photos per plant
  maxPhotoChars: 400000,     // one data URL (the app compresses to ~250 000 chars)
  maxPhotosChars: 3000000,   // all photos of one plant
};

const ID_RE = /^[A-Za-z0-9_-]+$/;
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidId(id) {
  return typeof id === 'string'
    && id.length >= LIMITS.idMin
    && id.length <= LIMITS.idMax
    && ID_RE.test(id);
}

// plantId has the form "p_xxxxxxxx" (see uid() in index.html); tests use similar values.
export function isValidPlantId(id) {
  return typeof id === 'string' && id.length >= 1 && id.length <= 64 && ID_RE.test(id);
}

// Returns a parsed object, or null if the body is not a JSON object.
export function parseBody(body) {
  let b = body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (e) { return null; }
  }
  return b && typeof b === 'object' && !Array.isArray(b) ? b : null;
}

// Returns an error message, or null if the list of plants is acceptable.
export function validatePlants(plants) {
  if (!Array.isArray(plants)) return 'plants must be an array';
  if (plants.length > LIMITS.maxPlants) return 'too many plants';
  let total = 0;
  for (const p of plants) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return 'invalid plant';
    if (!isValidPlantId(p.id)) return 'invalid plant id';
    const size = JSON.stringify(p).length;
    if (size > LIMITS.maxPlantBytes) return 'plant is too large';
    total += size;
  }
  if (total > LIMITS.maxPlantsBytes) return 'list is too large';
  return null;
}

// photo: null (delete), a legacy data URL string, or an array of
// { id, url, date } / data URL strings. Returns an error message or null.
export function validatePhoto(photo) {
  if (photo === null || photo === undefined) return null;
  const items = Array.isArray(photo) ? photo : [photo];
  if (items.length > LIMITS.maxPhotos) return 'too many photos';
  let total = 0;
  for (const item of items) {
    const url = typeof item === 'string' ? item : item && item.url;
    if (typeof url !== 'string' || !IMAGE_RE.test(url)) return 'photo must be an image data URL';
    if (url.length > LIMITS.maxPhotoChars) return 'photo is too large';
    total += url.length;
  }
  if (total > LIMITS.maxPhotosChars) return 'photos are too large';
  return null;
}

// ---------- Reminders (Feature 9) ----------
const CODE_RE = /^[A-Za-z0-9_-]{32}$/;
export function isValidCode(code) { return typeof code === 'string' && CODE_RE.test(code); }
export function isValidToken(token) { return typeof token === 'string' && CODE_RE.test(token); }
export function isValidLang(lang) { return lang === 'uk' || lang === 'en'; }
export const MAX_BODY_BYTES = 10000;

// Request body size, from the header and from the parsed content.
export function bodyTooLarge(req, body) {
  const len = Number((req.headers || {})['content-length'] || 0);
  if (len > MAX_BODY_BYTES) return true;
  try { return JSON.stringify(body || {}).length > MAX_BODY_BYTES; } catch (e) { return true; }
}
