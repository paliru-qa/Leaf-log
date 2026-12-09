# Running the tests manually

How to run the Playwright suite on your own computer: the whole suite, a part of it, or one test. CI runs the same checks on every pull request (see [`.github/workflows/tests.yml`](../.github/workflows/tests.yml)); this guide is for running them by hand.

## 1. Before the first run

You need Node.js 22 or later (CI uses 22) and npm.

From the repository root:

```bash
npm ci                          # install dependencies from package-lock.json
npx playwright install chromium # download the browser Playwright uses
```

Run these again after `package-lock.json` changes (for example after a Playwright update).

No environment variables are needed. Every API call in the UI tests is mocked ([`tests/mocks/FakeBackend.ts`](../tests/mocks/FakeBackend.ts)), and the API tests use fakes, so the tests create no data in the real database and use no AI quota.

## 2. What gets tested

| Project | Folder | What it runs against |
|---|---|---|
| `api` | [`tests/api/`](../tests/api/) | API handlers called directly, no browser |
| `chromium` | [`tests/e2e/`](../tests/e2e/) | `index.html` from this repository in Desktop Chrome |

By default the UI tests open `index.html` from your working copy. Playwright starts a local static server on `http://localhost:4173` by itself; you do not need to start anything. So the tests check your local changes, not the deployed site.

## 3. Run the whole suite

```bash
npm test
```

Runs both projects. At the end Playwright prints a summary; if a test failed, the HTML report opens in the browser.

## 4. Run part of the suite

| Goal | Command |
|---|---|
| Only API tests | `npx playwright test --project=api` |
| Only UI tests | `npx playwright test --project=chromium` |
| Quick check, tests tagged `@smoke` | `npm run test:smoke` |
| One spec file | `npx playwright test tests/e2e/localization.spec.ts` |
| Several files | `npx playwright test tests/e2e/crud.spec.ts tests/e2e/watering.spec.ts` |
| One test by its ID | `npx playwright test --grep " L1:"` |
| Tests whose title contains a word | `npx playwright test --grep "language"` |
| Everything except smoke | `npx playwright test --grep-invert @smoke` |
| One test by line number | `npx playwright test tests/e2e/localization.spec.ts:7` |

Test titles start with a stable ID (`SM1`, `L1`, `C3`, `LC-027` …) that matches the [Check List](Check_List.md) and the [requirements](Feature_Requirements.md). `--grep` is a search in the full title, so write the ID with a space before it and a colon after it (`" L1:"`). Without them `L1` also matches `SL1`, `L10`, `L11` and so on. Add `--list` to see which tests match without running them.

## 5. Watch the tests or step through them

| Goal | Command |
|---|---|
| See the browser while tests run | `npm run test:headed` |
| Interactive UI mode: pick tests, watch each step, rerun on save | `npx playwright test --ui` |
| Debug one test step by step (Playwright Inspector) | `npx playwright test --debug --grep " L1:"` |
| Run one worker at a time (easier to follow) | `npx playwright test --workers=1` |

Options can be combined, for example `npx playwright test tests/e2e/ai.spec.ts --headed --workers=1`.

## 6. Results and reports

| Goal | Command |
|---|---|
| Open the HTML report of the last run | `npm run test:report` |
| Open the trace of a failed test | `npx playwright show-trace test-results/<test-folder>/trace.zip` |

For a failed test Playwright keeps a trace (`trace: 'retain-on-failure'`): every step with a DOM snapshot, network requests and console messages. It is also linked from the HTML report.

Retries are off (`retries: 0`). A test that fails once is reported as failed; do not rerun until it passes, find out why it failed.

`playwright-report/` and `test-results/` are in `.gitignore`; each run overwrites them.

## 7. Run against a deployed site

```bash
npm run test:live
```

Runs the UI tests against https://leaf-log-six.vercel.app. The API is still mocked, so this is safe for production data. It checks only what is already deployed: tests for a change that is not deployed yet will fail there.

Another deployment, for example a Vercel preview:

```bash
BASE_URL=https://<preview-url> npx playwright test --project=chromium
```

## 8. Before you push

Run the same steps as CI, in the same order:

```bash
npm run lint
npm run typecheck
npx playwright test --project=api
npx playwright test --project=chromium
```

All four must pass. Lint allows no warnings (`--max-warnings 0`).

## 9. Common problems

| Symptom | Cause and fix |
|---|---|
| `Executable doesn't exist at …/chromium-…` | The browser is not installed or Playwright was updated. Run `npx playwright install chromium`. |
| UI tests show an old version of the page | Something else is already serving on port 4173, and Playwright reuses it. Stop that process (`lsof -i :4173`) and run again. |
| `Error: Timed out waiting … from config.webServer` | The local server did not start. Check that `npm ci` finished and port 4173 is free. |
| A test passes locally but fails with `npm run test:live` | The change is not deployed yet. Use `npm test` for local changes. |
| `test.only` makes CI fail | `forbidOnly` is on in CI. Remove `.only` before you push. |
