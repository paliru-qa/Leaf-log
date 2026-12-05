import { test, expect } from './fixtures';
// @ts-ignore - plain JS module of the API (ESM)
import { isValidId, isValidPlantId, validatePlants, validatePhoto, parseBody, LIMITS } from '../api/_validate.js';
// @ts-ignore
import plantsHandler from '../api/plants.js';
// @ts-ignore
import photoHandler from '../api/photo.js';

// Server-side input validation (SEC-006). These tests run without a browser and without a database:
// every rejected request must be answered before the database is touched.

const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

function call(handler: any, req: { method: string; query?: any; body?: any }) {
  return new Promise<{ status: number; json: any }>((resolve) => {
    const res: any = {
      statusCode: 200,
      setHeader() {},
      status(code: number) { this.statusCode = code; return this; },
      json(payload: any) { resolve({ status: this.statusCode, json: payload }); return this; },
    };
    handler({ query: {}, ...req }, res);
  });
}

test.describe('API validation: helpers', () => {
  test('V1: list id - allowed characters and length (old 8-char ids still work)', () => {
    for (const ok of ['rycu0sei', 'list-a', 'a1b2c3d4e5f6a7b8', 'A_b-9xyz']) expect(isValidId(ok), ok).toBe(true);
    for (const bad of ['', 'abc', 'a b c d e f', 'id/../x', 'id:with:colon', 'ід-кирилиця', 'x'.repeat(LIMITS.idMax + 1), 123, null, undefined, ['abcdefgh']]) {
      expect(isValidId(bad), String(bad)).toBe(false);
    }
  });

  test('V2: plant id - allowed characters', () => {
    expect(isValidPlantId('p_abc12345')).toBe(true);
    expect(isValidPlantId('p:bad')).toBe(false);
    expect(isValidPlantId('')).toBe(false);
  });

  test('V3: plants - must be an array of objects with a valid id', () => {
    expect(validatePlants([{ id: 'p_1', name: 'Монстера' }])).toBeNull();
    expect(validatePlants([])).toBeNull();
    expect(validatePlants('x')).not.toBeNull();
    expect(validatePlants({})).not.toBeNull();
    expect(validatePlants([null])).not.toBeNull();
    expect(validatePlants([{ name: 'no id' }])).not.toBeNull();
  });

  test('V4: plants - count and size limits', () => {
    const many = Array.from({ length: LIMITS.maxPlants + 1 }, (_, i) => ({ id: `p_${i}` }));
    expect(validatePlants(many)).toMatch(/too many/);
    expect(validatePlants(many.slice(0, LIMITS.maxPlants))).toBeNull();
    expect(validatePlants([{ id: 'p_1', instructions: 'x'.repeat(LIMITS.maxPlantBytes) }])).toMatch(/large/);
  });

  test('V5: photo - null deletes, image data URLs are accepted (array, legacy string)', () => {
    expect(validatePhoto(null)).toBeNull();
    expect(validatePhoto([{ id: 'ph_1', url: IMG, date: null }])).toBeNull();
    expect(validatePhoto(IMG)).toBeNull();
  });

  test('V6: photo - rejects non-images, scripts and oversized data', () => {
    expect(validatePhoto([{ url: 'https://example.com/x.png' }])).not.toBeNull();
    expect(validatePhoto([{ url: 'data:text/html;base64,PHNjcmlwdD4=' }])).not.toBeNull();
    expect(validatePhoto([{ url: 'javascript:alert(1)' }])).not.toBeNull();
    expect(validatePhoto([{ id: 'x' }])).not.toBeNull();
    expect(validatePhoto([{ url: IMG + 'A'.repeat(LIMITS.maxPhotoChars) }])).toMatch(/large/);
    expect(validatePhoto(Array.from({ length: LIMITS.maxPhotos + 1 }, () => ({ url: IMG })))).toMatch(/too many/);
  });

  test('V7: body - invalid JSON or non-object gives null', () => {
    expect(parseBody('{not json')).toBeNull();
    expect(parseBody('[1,2]')).toBeNull();
    expect(parseBody(null)).toBeNull();
    expect(parseBody('{"a":1}')).toEqual({ a: 1 });
  });
});

test.describe('API validation: routes answer before touching the database', () => {
  test('V8: /api/plants rejects a bad id, a broken body and bad plants', async () => {
    expect((await call(plantsHandler, { method: 'GET', query: {} })).status).toBe(400);
    expect((await call(plantsHandler, { method: 'GET', query: { id: 'a/../b' } })).status).toBe(400);
    expect((await call(plantsHandler, { method: 'POST', body: '{broken' })).status).toBe(400);
    expect((await call(plantsHandler, { method: 'POST', body: { id: 'valid-id1', plants: 'x' } })).status).toBe(400);
    expect((await call(plantsHandler, { method: 'POST', body: { id: 'valid-id1', plants: [{ id: 'p_1', instructions: 'x'.repeat(LIMITS.maxPlantBytes) }] } })).status).toBe(413);
  });

  test('V9: /api/plants - error text has no internal details', async () => {
    const r = await call(plantsHandler, { method: 'POST', body: '{broken' });
    expect(JSON.stringify(r.json)).not.toMatch(/SyntaxError|JSON|at |stack/i);
  });

  test('V10: /api/plants - other methods give 405', async () => {
    expect((await call(plantsHandler, { method: 'DELETE', query: { id: 'valid-id1' } })).status).toBe(405);
  });

  test('V11: /api/photo rejects bad ids, non-image data and oversized data', async () => {
    expect((await call(photoHandler, { method: 'GET', query: { id: 'valid-id1' } })).status).toBe(400);
    expect((await call(photoHandler, { method: 'GET', query: { id: 'bad id!', plantId: 'p_1' } })).status).toBe(400);
    expect((await call(photoHandler, { method: 'DELETE', query: { id: 'valid-id1', plantId: 'p:1' } })).status).toBe(400);
    expect((await call(photoHandler, { method: 'POST', body: { id: 'valid-id1', plantId: 'p_1', photo: [{ url: 'https://x.y/z.png' }] } })).status).toBe(400);
    expect((await call(photoHandler, { method: 'POST', body: { id: 'valid-id1', plantId: 'p_1', photo: [{ url: IMG + 'A'.repeat(LIMITS.maxPhotoChars) }] } })).status).toBe(413);
    expect((await call(photoHandler, { method: 'POST', body: '{broken' })).status).toBe(400);
  });
});

test.describe('List id generation', () => {
  test('V12: a new list gets a 16-character id', async ({ openApp, page }) => {
    await openApp({ path: '/' });
    const id = new URL(page.url()).searchParams.get('id');
    expect(id).toMatch(/^[a-f0-9]{16}$/);
  });
});
