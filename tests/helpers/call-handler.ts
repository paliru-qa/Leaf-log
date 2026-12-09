/** Request passed to a Vercel function handler in API tests. */
export type HandlerRequest = {
  method: string;
  query?: Record<string, unknown>;
  body?: unknown;
  headers?: Record<string, string>;
};

/** What the handler answered. The JSON shape differs per route, so specs read it loosely. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are route-specific; specs assert on their fields
export type HandlerResult = { status: number; json: any };

/** A Vercel function handler: (req, res) => void | Promise<void>. */
export type Handler = (req: HandlerRequest, res: FakeResponse) => unknown;

type FakeResponse = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  status(code: number): FakeResponse;
  json(payload: unknown): FakeResponse;
};

/**
 * Calls an API handler directly with a fake req/res, without a server or a browser.
 * Resolves as soon as the handler calls res.json(). The status defaults to 200, like on Vercel.
 */
export function callHandler(handler: Handler, req: HandlerRequest): Promise<HandlerResult> {
  return new Promise((resolve) => {
    const res: FakeResponse = {
      statusCode: 200,
      setHeader() {},
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, json: payload });
        return this;
      },
    };
    handler({ query: {}, headers: {}, ...req }, res);
  });
}
