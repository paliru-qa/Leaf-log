import { test, expect } from '@playwright/test';
import { FakeRedis } from './fake-redis';
// @ts-ignore - plain JS modules of the API (ESM)
import { createHandler as remindersHandler } from '../api/reminders.js';
// @ts-ignore
import { createHandler as webhookHandler } from '../api/telegram-webhook.js';
// @ts-ignore
import { createHandler as cronHandler } from '../api/cron-reminders.js';
// @ts-ignore
import { countDue, reminderText, ukForm, kyivDate } from '../api/_reminder-core.js';

// Server side of the Telegram reminder (Feature 9, PN-*, AC-PN-*): no browser, no real database, no real Telegram.

const SECRETS = { botToken: 'T', webhookSecret: 'wh-secret', cronSecret: 'cron-secret', botUsername: 'test_bot', appUrl: 'https://app.example' };
const LIST = 'list-aaaa1';
const TODAY = '2026-06-15';
const NOW = new Date('2026-06-15T07:00:00Z');

type Sent = { chatId: number; text: string; button?: { text: string; url: string } };

function setup(opts: { sendResult?: (chatId: number) => any } = {}) {
  const redis = new FakeRedis();
  const sent: Sent[] = [];
  const deps = {
    getRedis: () => redis,
    send: async (_t: string, chatId: number, text: string, button?: any) => {
      sent.push({ chatId, text, button });
      return opts.sendResult ? opts.sendResult(chatId) : { ok: true };
    },
    now: () => NOW,
    config: () => SECRETS,
  };
  return { redis, sent, deps, reminders: remindersHandler(deps), webhook: webhookHandler(deps), cron: cronHandler(deps) };
}

async function call(handler: any, req: { method: string; query?: any; body?: any; headers?: any }) {
  return new Promise<{ status: number; json: any }>((resolve) => {
    const res: any = { statusCode: 200, setHeader() {}, status(c: number) { this.statusCode = c; return this; }, json(p: any) { resolve({ status: this.statusCode, json: p }); return this; } };
    handler({ query: {}, headers: {}, ...req }, res);
  });
}

const plant = (o: any = {}) => ({ id: `p_${Math.random().toString(36).slice(2, 8)}`, waterFreq: 7, lastWatered: TODAY, fertEnabled: true, fertFreq: 30, lastFertilized: TODAY, ...o });
const thirsty = (o: any = {}) => plant({ lastWatered: '2026-06-01', ...o });
const hungry = (o: any = {}) => plant({ lastFertilized: '2026-05-01', ...o });

async function requestCode(s: ReturnType<typeof setup>, lang = 'en', id = LIST) {
  await s.redis.set(`household:${id}:plants`, []);
  return call(s.reminders, { method: 'POST', body: { action: 'request-code', id, lang } });
}
const startMsg = (chatId: number, text: string, extra: any = {}) => ({
  method: 'POST', headers: { 'x-telegram-bot-api-secret-token': SECRETS.webhookSecret },
  body: { message: { chat: { id: chatId, type: 'private', ...extra.chat }, from: { language_code: extra.userLang || 'en' }, text } },
});
async function link(s: ReturnType<typeof setup>, chatId = 111, lang = 'en', id = LIST) {
  const r = await requestCode(s, lang, id);
  await call(s.webhook, startMsg(chatId, `/start ${r.json.code}`));
  return r.json;
}

test.describe('Reminder text and due rules', () => {
  test('R1: the three texts in English and Ukrainian (PN-107)', () => {
    expect(reminderText(3, 2, 'en')).toBe("3 of your plants are thirsty, and 2 wouldn't say no to a snack too");
    expect(reminderText(3, 0, 'en')).toBe('3 of your plants are thirsty');
    expect(reminderText(0, 2, 'en')).toBe("2 of your plants wouldn't mind a snack today");
    expect(reminderText(3, 2, 'uk')).toBe('3 ваші рослинки хочуть пити, а 2 не проти ще й підживитись');
    expect(reminderText(3, 0, 'uk')).toBe('3 ваші рослинки хочуть пити');
    expect(reminderText(0, 2, 'uk')).toBe('2 ваші рослинки не проти підживитись');
    expect(reminderText(0, 0, 'en')).toBeNull();
  });

  test('R2: number grammar for 0, 1, 2, 4, 5, 11, 12, 21 (PN-108, AC-PN-07)', () => {
    const uk: Record<number, string> = {
      1: '1 ваша рослинка хоче пити', 2: '2 ваші рослинки хочуть пити', 4: '4 ваші рослинки хочуть пити',
      5: '5 ваших рослинок хочуть пити', 11: '11 ваших рослинок хочуть пити', 12: '12 ваших рослинок хочуть пити',
      21: '21 ваша рослинка хоче пити',
    };
    for (const [n, text] of Object.entries(uk)) expect(reminderText(Number(n), 0, 'uk'), n).toBe(text);
    expect(reminderText(1, 0, 'en')).toBe('1 of your plants is thirsty');
    expect(reminderText(2, 0, 'en')).toBe('2 of your plants are thirsty');
    expect(reminderText(0, 1, 'uk')).toBe('1 ваша рослинка не проти підживитись');
    expect(reminderText(0, 11, 'uk')).toBe('11 ваших рослинок не проти підживитись');
    expect([ukForm(13), ukForm(14), ukForm(22), ukForm(100)]).toEqual(['many', 'many', 'few', 'many']);
  });

  test('R3: due rules match the app (interval boundary, missing dates, fertilizing off) (PN-103, AC-PN-08)', () => {
    expect(countDue([plant({ waterFreq: 7, lastWatered: '2026-06-08' })], TODAY).W).toBe(1); // exactly N days = due
    expect(countDue([plant({ waterFreq: 7, lastWatered: '2026-06-09' })], TODAY).W).toBe(0);
    expect(countDue([plant({ lastWatered: undefined })], TODAY).W).toBe(1);
    expect(countDue([plant({ fertEnabled: false, lastFertilized: '2020-01-01' })], TODAY).F).toBe(0);
    expect(countDue([plant({ fertEnabled: true, lastFertilized: undefined })], TODAY).F).toBe(1);
    expect(countDue([plant({ waterFreq: 0, lastWatered: '2026-06-10' })], TODAY).W).toBe(0); // 0 falls back to 7, like the app
    expect(countDue(null, TODAY)).toEqual({ W: 0, F: 0 });
  });

  test('R4: "today" is the Kyiv date (PN-102)', () => {
    expect(kyivDate(new Date('2026-12-05T22:30:00Z'))).toBe('2026-12-06');
    expect(kyivDate(new Date('2026-07-01T20:30:00Z'))).toBe('2026-07-01');
    expect(kyivDate(new Date('2026-07-01T21:30:00Z'))).toBe('2026-07-02');
  });
});

test.describe('Linking through the bot', () => {
  test('R5: code request, Start creates one Link, bot confirms in the stored language (AC-PN-02)', async () => {
    const s = setup();
    const r = await requestCode(s, 'uk');
    expect(r.status).toBe(200);
    expect(r.json.botUrl).toBe(`https://t.me/test_bot?start=${r.json.code}`);
    expect(r.json.code).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect((await call(s.reminders, { method: 'GET', query: { code: r.json.code } })).json.status).toBe('pending');

    await call(s.webhook, startMsg(111, `/start ${r.json.code}`));
    expect(s.sent.at(-1)!.text).toContain('Готово!');
    expect((await call(s.reminders, { method: 'GET', query: { code: r.json.code } })).json.status).toBe('linked');
    const links = await s.redis.hgetall('rem:links');
    expect(Object.keys(links)).toEqual([`111:${LIST}`]);
  });

  test('R6: expired, used, unknown and malformed codes create no Link (AC-PN-03)', async () => {
    const s = setup();
    const r = await requestCode(s);
    s.redis.advance(601);
    await call(s.webhook, startMsg(111, `/start ${r.json.code}`));
    expect(s.sent.at(-1)!.text).toContain('expired');

    const r2 = await requestCode(s);
    await call(s.webhook, startMsg(111, `/start ${r2.json.code}`));
    await call(s.webhook, startMsg(222, `/start ${r2.json.code}`)); // used: single use
    expect(s.sent.at(-1)!.text).toContain('expired');

    await call(s.webhook, startMsg(111, '/start unknowncodeunknowncodeunknown123'));
    await call(s.webhook, startMsg(111, '/start <script>'));
    expect(s.sent.at(-1)!.text).toContain('expired');
    expect(Object.keys((await s.redis.hgetall('rem:links')) || {})).toEqual([`111:${LIST}`]);
  });

  test('R7: the same chat and list twice gives one Link (AC-PN-04)', async () => {
    const s = setup();
    await link(s, 111);
    await link(s, 111);
    expect(Object.keys((await s.redis.hgetall('rem:links')) || {})).toHaveLength(1);
  });

  test('R8: limits: 5 Links per list, 3 lists per chat (PN-408)', async () => {
    const s = setup();
    for (let chat = 1; chat <= 5; chat++) await link(s, chat);
    const over = await requestCode(s); // list already has 5
    expect(over.status).toBe(409);

    const s2 = setup();
    for (let i = 1; i <= 3; i++) await link(s2, 500, 'en', `list-chat${i}`);
    await link(s2, 500, 'en', 'list-chat4');
    expect(s2.sent.at(-1)!.text).toContain('Too many');
    expect(Object.keys((await s2.redis.hgetall('rem:links')) || {})).toHaveLength(3);
  });

  test('R9: the Link stores only the allowed data (AC-PN-15, PN-301)', async () => {
    const s = setup();
    await link(s, 111);
    const l = (await s.redis.hgetall('rem:links'))[`111:${LIST}`];
    expect(Object.keys(l).sort()).toEqual(['chatId', 'created', 'id', 'lang', 'lastSent', 'tokenHash'].sort());
    expect(l.tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  test('R10: /stop, /help, unknown text, group chats (PN-008, AC-PN-16)', async () => {
    const s = setup();
    await link(s, 111, 'uk');
    await call(s.webhook, startMsg(111, '/stop'));
    expect(s.sent.at(-1)!.text).toBe('Нагадування вимкнено.');
    expect(Object.keys((await s.redis.hgetall('rem:links')) || {})).toHaveLength(0);

    await call(s.webhook, startMsg(111, '/help'));
    expect(s.sent.at(-1)!.text).toContain('bell');
    expect(s.sent.at(-1)!.text).toContain('дзвіночок');
    await call(s.webhook, startMsg(111, 'hello there'));
    expect(s.sent.at(-1)!.text).toContain('LeafLOG');

    const before = s.sent.length;
    await call(s.webhook, startMsg(-100, '/start', { chat: { type: 'group' } }));
    expect(s.sent.length).toBe(before);
  });
});

test.describe('Turning off from the app', () => {
  test('R11: only the holder of the token can turn off (AC-PN-13, PN-403)', async () => {
    const s = setup();
    const { token } = await link(s, 111, 'en');
    expect((await call(s.reminders, { method: 'POST', body: { action: 'off', id: LIST, token: 'x'.repeat(32) } })).status).toBe(403);
    expect((await call(s.reminders, { method: 'POST', body: { action: 'off', id: LIST } })).status).toBe(400);
    expect(Object.keys((await s.redis.hgetall('rem:links')) || {})).toHaveLength(1);

    expect((await call(s.reminders, { method: 'POST', body: { action: 'off', id: LIST, token } })).status).toBe(200);
    expect(Object.keys((await s.redis.hgetall('rem:links')) || {})).toHaveLength(0);
    expect(s.sent.at(-1)!.text).toBe('Reminders are off.');
  });

  test('R12: the token of one list cannot turn off another list', async () => {
    const s = setup();
    const a = await link(s, 111, 'en', 'list-aaaa1');
    await link(s, 222, 'en', 'list-bbbb2');
    expect((await call(s.reminders, { method: 'POST', body: { action: 'off', id: 'list-bbbb2', token: a.token } })).status).toBe(403);
  });
});

test.describe('Daily run', () => {
  const cronReq = { method: 'GET', headers: { authorization: `Bearer ${SECRETS.cronSecret}` } };

  test('R13: one message per case with the right text and the button (AC-PN-06, PN-110)', async () => {
    const s = setup();
    await link(s, 111, 'en');
    await s.redis.set(`household:${LIST}:plants`, [thirsty(), thirsty(), thirsty(), hungry(), hungry()]);
    const r = await call(s.cron, cronReq);
    expect(r.json).toMatchObject({ ok: true, sent: 1 });
    const m = s.sent.at(-1)!;
    expect(m.chatId).toBe(111);
    expect(m.text).toBe("3 of your plants are thirsty, and 2 wouldn't say no to a snack too");
    expect(m.button).toEqual({ text: 'Open LeafLOG', url: `https://app.example/?id=${LIST}` });
  });

  test('R14: nothing due, empty list or deleted list sends nothing (PN-104)', async () => {
    const s = setup();
    await link(s, 111, 'en');
    const before = s.sent.length;
    await s.redis.set(`household:${LIST}:plants`, [plant()]);
    await call(s.cron, cronReq);
    await s.redis.set(`household:${LIST}:plants`, []);
    await call(s.cron, cronReq);
    await s.redis.del(`household:${LIST}:plants`);
    await call(s.cron, cronReq);
    expect(s.sent.length).toBe(before);
  });

  test('R15: running twice on one day sends one message per Link (AC-PN-09)', async () => {
    const s = setup();
    await link(s, 111, 'en');
    await s.redis.set(`household:${LIST}:plants`, [thirsty()]);
    await call(s.cron, cronReq);
    const second = await call(s.cron, cronReq);
    expect(second.json.sent).toBe(0);
    expect(s.sent.filter((m) => m.text.includes('thirsty'))).toHaveLength(1);
  });

  test('R16: the message follows the language at link time and has no plant names (AC-PN-10, AC-PN-15)', async () => {
    const s = setup();
    await link(s, 111, 'uk');
    await s.redis.set(`household:${LIST}:plants`, [thirsty({ name: 'Секретна Монстера' })]);
    await call(s.cron, cronReq);
    const m = s.sent.at(-1)!;
    expect(m.text).toBe('1 ваша рослинка хоче пити');
    expect(JSON.stringify(m)).not.toContain('Монстера');
    expect(m.button!.text).toBe('Відкрити LeafLOG');
  });

  test('R17: a plant watered before the run is not counted; fertilizing off is never counted (AC-PN-08)', async () => {
    const s = setup();
    await link(s, 111, 'en');
    await s.redis.set(`household:${LIST}:plants`, [plant({ lastWatered: TODAY }), thirsty({ fertEnabled: false, lastFertilized: '2020-01-01' })]);
    await call(s.cron, cronReq);
    expect(s.sent.at(-1)!.text).toBe('1 of your plants is thirsty');
  });

  test('R18: blocked chat: its Links are deleted, the others still get a message (AC-PN-14)', async () => {
    const s = setup({ sendResult: (chat) => (chat === 111 ? { ok: false, gone: true } : { ok: true }) });
    await link(s, 111, 'en');
    await link(s, 222, 'en');
    await s.redis.set(`household:${LIST}:plants`, [thirsty()]);
    const r = await call(s.cron, cronReq);
    expect(r.json).toMatchObject({ sent: 1, removed: 1 });
    expect(Object.keys((await s.redis.hgetall('rem:links')) || {})).toEqual([`222:${LIST}`]);
  });

  test('R19: a send failure for one chat does not stop the others and is retried next run (PN-409)', async () => {
    let fail = true;
    const s = setup({ sendResult: (chat) => (chat === 111 && fail ? { ok: false, gone: false } : { ok: true }) });
    await link(s, 111, 'en');
    await link(s, 222, 'en');
    await s.redis.set(`household:${LIST}:plants`, [thirsty()]);
    const first = await call(s.cron, cronReq);
    expect(first.json).toMatchObject({ sent: 1, failed: 1 });
    fail = false;
    const second = await call(s.cron, cronReq);
    expect(second.json.sent).toBe(1); // only the chat that failed
  });
});

test.describe('Security of the new routes', () => {
  test('R20: webhook and cron answer 401 without the secret and change nothing (AC-PN-12)', async () => {
    const s = setup();
    const r = await requestCode(s);
    const noHeader = await call(s.webhook, { method: 'POST', body: { message: { chat: { id: 1, type: 'private' }, text: `/start ${r.json.code}` } } });
    const wrong = await call(s.webhook, { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 'nope' }, body: { message: { chat: { id: 1, type: 'private' }, text: `/start ${r.json.code}` } } });
    expect([noHeader.status, wrong.status]).toEqual([401, 401]);
    expect(await s.redis.hgetall('rem:links')).toBeNull();
    expect(s.sent).toHaveLength(0);

    expect((await call(s.cron, { method: 'GET' })).status).toBe(401);
    expect((await call(s.cron, { method: 'GET', headers: { authorization: 'Bearer wrong' } })).status).toBe(401);
    expect(s.sent).toHaveLength(0);
  });

  test('R21: when secrets are not configured the routes stay closed', async () => {
    const s = setup();
    const closed = { ...s.deps, config: () => ({ ...SECRETS, webhookSecret: '', cronSecret: '' }) };
    expect((await call(webhookHandler(closed), { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': '' }, body: {} })).status).toBe(401);
    expect((await call(cronHandler(closed), { method: 'GET', headers: { authorization: 'Bearer ' } })).status).toBe(401);
  });

  test('R22: invalid list id, language, code, body and oversized body are rejected (AC-PN-13, PN-406)', async () => {
    const s = setup();
    await s.redis.set(`household:${LIST}:plants`, []);
    const post = (body: any, headers: any = {}) => call(s.reminders, { method: 'POST', body, headers });
    expect((await post({ action: 'request-code', id: 'bad id!', lang: 'en' })).status).toBe(400);
    expect((await post({ action: 'request-code', id: LIST, lang: 'de' })).status).toBe(400);
    expect((await post({ action: 'unknown', id: LIST })).status).toBe(400);
    expect((await post('{broken')).status).toBe(400);
    expect((await post({ action: 'request-code', id: LIST, lang: 'en' }, { 'content-length': '50000' })).status).toBe(413);
    expect((await call(s.reminders, { method: 'GET', query: { code: 'short' } })).status).toBe(400);
    expect((await call(s.reminders, { method: 'DELETE' })).status).toBe(405);
    expect((await post({ action: 'request-code', id: 'list-nonexistent', lang: 'en' })).status).toBe(404);
    expect(await s.redis.get('rem:code:undefined')).toBeNull();
  });

  test('R23: rate limit on code requests per list (PN-407)', async () => {
    const s = setup();
    await s.redis.set(`household:${LIST}:plants`, []);
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await call(s.reminders, { method: 'POST', body: { action: 'request-code', id: LIST, lang: 'en' } })).status);
    expect(statuses.slice(0, 10).every((x) => x === 200)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
    s.redis.advance(3601);
    expect((await call(s.reminders, { method: 'POST', body: { action: 'request-code', id: LIST, lang: 'en' } })).status).toBe(200);
  });

  test('R24: errors do not reveal internal details (PN-409)', async () => {
    const s = setup();
    const broken = { ...s.deps, getRedis: () => ({ get: async () => { throw new Error('ECONNREFUSED upstash-secret-host'); }, incr: async () => { throw new Error('ECONNREFUSED upstash-secret-host'); } }) };
    const r = await call(remindersHandler(broken), { method: 'GET', query: { code: 'a'.repeat(32) } });
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.json)).not.toMatch(/ECONNREFUSED|upstash|secret/i);
  });
});
