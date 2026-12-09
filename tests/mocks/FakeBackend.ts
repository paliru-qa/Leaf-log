import type { Page, Route } from '@playwright/test';
import type { Plant } from '../data/plants';

type AiReply = { json: Record<string, unknown>; status: number };

export type Photo = { id: string; url: string; date: string | null };

/**
 * In-memory replacement of the backend (/api/plants, /api/photo).
 * Tests never touch the real Upstash Redis and do not depend on each other.
 */
export class FakeBackend {
  private lists = new Map<string, Plant[]>();
  private photos = new Map<string, Photo[]>();
  /** All writes to /api/plants (POST), in the order received. */
  plantWrites: { id: string; plants: Plant[] }[] = [];
  /** URLs of all requests to /api/diagnose and /api/generate-instructions. */
  aiRequests: string[] = [];
  /** Bodies of the AI requests, in the order received. */
  diagnoseRequests: Record<string, string>[] = [];
  generateRequests: Record<string, string>[] = [];
  /** What the mocked AI endpoints answer; unset means "AI unavailable" (500). */
  private aiReplies: { diagnose?: AiReply; generate?: AiReply } = {};
  photoDeletes: string[] = [];
  /** Requests to /api/reminders (Telegram reminder), in the order received. */
  reminderRequests: { method: string; query: string; body: unknown }[] = [];
  /** What the mocked /api/reminders answers. Tests change these values. */
  reminder = {
    requestStatus: 200,
    codeStatus: 'pending' as 'pending' | 'linked' | 'expired',
    offStatus: 200,
    botUrl: `https://t.me/leaflog_reminder_bot?start=${'c'.repeat(32)}`,
  };

  /** Mocks /api/diagnose (Ask AI). Example: mockDiagnose({ answer: 'ok' }), or mockDiagnose({ error: 'x' }, 500). */
  mockDiagnose(json: Record<string, unknown>, status = 200) {
    this.aiReplies.diagnose = { json, status };
  }
  /** Mocks /api/generate-instructions. Example: mockGenerate({ instructions: 'x', waterDays: 5, fertDays: 20 }). */
  mockGenerate(json: Record<string, unknown>, status = 200) {
    this.aiReplies.generate = { json, status };
  }

  seed(listId: string, plants: Plant[]) {
    this.lists.set(listId, structuredClone(plants));
  }
  seedPhotos(listId: string, plantId: string, photos: Photo[]) {
    this.photos.set(`${listId}:${plantId}`, photos);
  }
  plants(listId: string): Plant[] {
    return this.lists.get(listId) ?? [];
  }
  plant(listId: string, name: string): Plant | undefined {
    return this.plants(listId).find((p) => p.name === name);
  }
  photosOf(listId: string, plantId: string): Photo[] {
    return this.photos.get(`${listId}:${plantId}`) ?? [];
  }

  async install(page: Page) {
    await page.route('**/api/plants**', async (route) => {
      const req = route.request();
      if (req.method() === 'GET') {
        const id = new URL(req.url()).searchParams.get('id') ?? '';
        return route.fulfill({ json: { plants: this.plants(id) } });
      }
      const body = req.postDataJSON() as { id: string; plants: Plant[] };
      this.lists.set(body.id, body.plants);
      this.plantWrites.push(structuredClone(body));
      return route.fulfill({ json: { ok: true } });
    });

    await page.route('**/api/photo**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (req.method() === 'GET') {
        const key = `${url.searchParams.get('id')}:${url.searchParams.get('plantId')}`;
        return route.fulfill({ json: { photo: this.photos.get(key) ?? null } });
      }
      if (req.method() === 'DELETE') {
        const key = `${url.searchParams.get('id')}:${url.searchParams.get('plantId')}`;
        this.photos.delete(key);
        this.photoDeletes.push(url.searchParams.get('plantId') ?? '');
        return route.fulfill({ json: { ok: true } });
      }
      const body = req.postDataJSON() as { id: string; plantId: string; photo: Photo[] | null };
      const key = `${body.id}:${body.plantId}`;
      if (body.photo) this.photos.set(key, body.photo);
      else this.photos.delete(key);
      return route.fulfill({ json: { ok: true } });
    });

    await page.route('**/api/reminders**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const body = req.method() === 'POST' ? req.postDataJSON() : null;
      this.reminderRequests.push({ method: req.method(), query: url.search, body });
      if (req.method() === 'GET') return route.fulfill({ json: { status: this.reminder.codeStatus } });
      if (body?.action === 'request-code') {
        if (this.reminder.requestStatus !== 200) return route.fulfill({ status: this.reminder.requestStatus, json: { error: 'mocked' } });
        return route.fulfill({ json: { code: 'c'.repeat(32), token: 't'.repeat(32), botUrl: this.reminder.botUrl } });
      }
      if (this.reminder.offStatus !== 200) return route.fulfill({ status: this.reminder.offStatus, json: { error: 'mocked' } });
      return route.fulfill({ json: { ok: true } });
    });

    // AI is "unavailable" by default: the silent auto-suggest on blur of the name field
    // then changes nothing in the form. AI tests set an answer with mockDiagnose / mockGenerate.
    const ai = (kind: 'diagnose' | 'generate', requests: Record<string, string>[]) => async (route: Route) => {
      this.aiRequests.push(route.request().url());
      requests.push(route.request().postDataJSON());
      const reply = this.aiReplies[kind];
      if (!reply) return route.fulfill({ status: 500, json: { error: 'AI mocked off' } });
      return route.fulfill({ status: reply.status, json: reply.json });
    };
    await page.route('**/api/generate-instructions', ai('generate', this.generateRequests));
    await page.route('**/api/diagnose', ai('diagnose', this.diagnoseRequests));
  }
}
