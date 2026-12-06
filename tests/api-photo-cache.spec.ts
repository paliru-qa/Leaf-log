import { test, expect } from './fixtures';
// @ts-ignore - plain JS module of the API (ESM)
import { applyPhotoCache, etagOf, PHOTO_CACHE_CONTROL } from '../api/_http-cache.js';

// Caching of GET /api/photo (performance). Runs without a browser and without a database.

const PHOTO = [{ id: 'a', url: 'data:image/png;base64,iVBORw0KGgo=', date: '2026-06-15' }];

function run(headers: Record<string, string>, stored: unknown) {
  const out: { status: number; ended: boolean; headers: Record<string, string> } = { status: 200, ended: false, headers: {} };
  const res: any = {
    setHeader(k: string, v: string) { out.headers[k] = v; },
    status(code: number) { out.status = code; return this; },
    end() { out.ended = true; return this; },
  };
  const answered = applyPhotoCache({ headers }, res, stored);
  return { answered, ...out };
}

test.describe('Photo cache headers', () => {
  test('PC1: the first request gets Cache-Control and an ETag, the body is sent', () => {
    const r = run({}, PHOTO);
    expect(r.answered).toBe(false);
    expect(r.headers['Cache-Control']).toBe(PHOTO_CACHE_CONTROL);
    expect(r.headers['Cache-Control']).toContain('private'); // never kept by a shared cache
    expect(r.headers['ETag']).toBe(etagOf(PHOTO));
  });

  test('PC2: the same ETag from the browser gives 304 with no body', () => {
    const r = run({ 'if-none-match': etagOf(PHOTO) }, PHOTO);
    expect(r.answered).toBe(true);
    expect(r.status).toBe(304);
    expect(r.ended).toBe(true);
  });

  test('PC3: a changed, removed or different photo gives a new ETag and the full answer', () => {
    const old = etagOf(PHOTO);
    const changed = [{ ...PHOTO[0], date: '2026-06-16' }];
    expect(etagOf(changed)).not.toBe(old);
    expect(etagOf(null)).not.toBe(old);
    for (const stored of [changed, null]) {
      const r = run({ 'if-none-match': old }, stored);
      expect(r.answered).toBe(false);
      expect(r.status).toBe(200);
    }
  });

  test('PC4: weak validators and lists of ETags are understood', () => {
    expect(run({ 'if-none-match': `W/${etagOf(PHOTO)}` }, PHOTO).status).toBe(304);
    expect(run({ 'if-none-match': `"other", ${etagOf(PHOTO)}` }, PHOTO).status).toBe(304);
    expect(run({ 'if-none-match': '"other"' }, PHOTO).answered).toBe(false);
  });
});
