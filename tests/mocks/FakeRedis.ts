/**
 * In-memory replacement of the Upstash Redis client for server-side tests (Feature 9).
 * Supports only the commands used by the reminder routes. Values are stored as JSON,
 * like the real client does, so objects come back as copies. Time is controlled by the test.
 */
export class FakeRedis {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- like the real Upstash client, stored values are arbitrary JSON and specs read their fields
  private data = new Map<string, any>();
  private expires = new Map<string, number>();
  now = 0; // ms

  private alive(key: string) {
    const e = this.expires.get(key);
    if (e !== undefined && e <= this.now) { this.data.delete(key); this.expires.delete(key); }
    return this.data.has(key);
  }
  private copy<T>(v: T): T { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  async get(key: string) { return this.alive(key) ? this.copy(this.data.get(key)) : null; }
  async set(key: string, value: unknown, opts?: { ex?: number }) {
    this.data.set(key, this.copy(value));
    if (opts?.ex) this.expires.set(key, this.now + opts.ex * 1000); else this.expires.delete(key);
    return 'OK';
  }
  async del(key: string) { const had = this.alive(key); this.data.delete(key); this.expires.delete(key); return had ? 1 : 0; }
  async incr(key: string) { const n = (this.alive(key) ? this.data.get(key) : 0) + 1; this.data.set(key, n); return n; }
  async expire(key: string, sec: number) { this.expires.set(key, this.now + sec * 1000); return 1; }
  async hset(key: string, fields: Record<string, unknown>) {
    const h = this.alive(key) ? this.data.get(key) : {};
    for (const [f, v] of Object.entries(fields)) h[f] = this.copy(v);
    this.data.set(key, h);
    return Object.keys(fields).length;
  }
  async hgetall(key: string) { return this.alive(key) ? this.copy(this.data.get(key)) : null; }
  async hdel(key: string, field: string) {
    const h = this.alive(key) ? this.data.get(key) : null;
    if (!h || !(field in h)) return 0;
    delete h[field];
    return 1;
  }
  advance(seconds: number) { this.now += seconds * 1000; }
}
