# LeafLOG QA Portfolio Project

[![Tests](https://github.com/paliru-qa/Leaf-log/actions/workflows/tests.yml/badge.svg)](https://github.com/paliru-qa/Leaf-log/actions/workflows/tests.yml)
![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33?logo=playwright&logoColor=white)

End-to-end QA work on a **live web application**: requirements reverse-engineered from the product, a test plan and checklist, a Playwright automation suite, bug reports, and a security review.

**The application:** LeafLOG is a bilingual (UA/EN) plant care tracker: watering and fertilizing schedules, shared plant lists by link, a fertilizing calendar, photo before/after comparison and AI-assisted care features.

| | |
|---|---|
| **Live app** | https://leaf-log-six.vercel.app |
| **Demo list** | https://leaf-log-six.vercel.app/?id=rycu0sei |
| **Stack under test** | single-page web app, Vercel serverless API, Upstash Redis, Groq (LLM) |

> Personal shared-list links are omitted for privacy.

---

## What to look at in 2 minutes

| If you want to see… | Open |
|---|---|
| How I turn a working product into requirements | [`Functional_Requirements_v2_0.md`](docs/Functional_Requirements_v2_0.md) |
| How requirements evolve with each feature | [`Feature_Requirements_v1.2`](docs/Feature_Requirements_v1.2.md) · [`v2.1`](docs/Feature_Requirements_v2.1.md) · [`v3.0`](docs/Feature_Requirements_v3.0.md) · [`v3.1`](docs/Feature_Requirements_v3.1.md) · [`v3.2`](docs/Feature_Requirements_v3.2.md) |
| How I plan testing: scope, risks, environments, scenarios | [`Test_Plan.md`](docs/Test_Plan.md) |
| A working regression checklist | [`Check_List.md`](docs/Check_List.md) |
| How I report defects | [`Bug_reports.md`](docs/Bug_reports.md) |
| Automated tests | [`tests/`](tests/) (Playwright + TypeScript) |
| Security testing results | [`Security_Findings.md`](docs/Security_Findings.md) |
| Accessibility audit (WCAG 2.2 AA) | [`Accessibility_Audit.md`](docs/Accessibility_Audit.md) |
| Accessibility bug reports | [`Accessibility_Bug_Reports.md`](docs/Accessibility_Bug_Reports.md) |

---

## At a glance

| Area | What is there |
|---|---|
| Functional requirements | numbered requirements (`FR-*`), plus business rules, known limitations, non-functional requirements |
| Feature requirement documents | one per feature, each with goals, numbered requirements and acceptance criteria |
| Regression checklist | checks grouped by app area, versioned with the Test Plan |
| Automated tests | UI and API tests with a `@smoke` subset, run by CI on every pull request |
| Bug reports | functional and accessibility bug reports with steps, evidence and status |
| Security review | findings with severity, steps and recommendations; no XSS found |

---

## Highlights

**Requirements before tests, tests before code.** The English-name feature (`nameEn`, `instructionsEn`) was specified first ([Feature Requirements v3.1](docs/Feature_Requirements_v3.1.md), IDs `LC-*` with acceptance criteria), then the Test Plan and Checklist were updated, then the feature was implemented together with 40 automated tests that trace back to those IDs.

**Found a gap between requirement and behaviour.** The requirements said AI answers follow the selected UI language, but the product always replied in Ukrainian ([BR-003](docs/Bug_reports.md)). The bug was fixed, and it is now covered by automated tests, including checks of the request sent to the backend.

**Tests that can fail.** For new features I removed the fix and confirmed that the new tests fail without it (for example 14 of 25 form tests), so a green run means something.

**Safe to run against production.** The UI suite mocks every API route (`/api/plants`, `/api/photo`, both AI endpoints, `/api/reminders`). It can run against the live site and creates no data in the real database and spends no AI quota.

**Security thinking, not only a scan.** An automated OWASP ZAP baseline was combined with manual XSS attempts (5 payloads in every text field, UA and EN, across every screen; on the live site and on a local copy with a mocked API), response-header analysis and a code review of the API. Every finding has a severity, steps and a recommendation, and each is marked as confirmed on the live site or found by code review.

---

## Test automation

Playwright + TypeScript. Test titles and comments are in English, with stable IDs (`C1`, `W2`, `A5`, `LC-027` …) that map to the checklist and requirements. The application UI is Ukrainian, so UI labels and plant names in assertions stay in Ukrainian (titles give the English meaning, for example `"Полито" (Watered)`).

UI specs are in [`tests/e2e/`](tests/e2e/) (Playwright project `chromium`); specs that call the API handlers directly are in [`tests/api/`](tests/api/) (project `api`, no browser).

| Spec | What it covers |
|---|---|
| `e2e/smoke.spec.ts` | the app loads, no console errors, empty state, cards, header, forms and details open, footer |
| `e2e/crud.spec.ts` | add / edit / delete plant, validation, persistence after reload |
| `e2e/watering.spec.ts` | watering and fertilizing status logic, boundary values, date popover |
| `e2e/filters.spec.ts` | status filters and empty filter state |
| `e2e/bulk.spec.ts`, `e2e/modes.spec.ts`, `e2e/reorder-details.spec.ts` | bulk actions with undo, Caretaker mode, reorder, mode exclusivity, details view |
| `e2e/localization.spec.ts` | UA ⇄ EN switching across screens, persistence |
| `e2e/localized-content*.spec.ts` | English plant name/instructions: display fallback, form saving, hint, data preserved by other actions |
| `e2e/ai.spec.ts`, `api/api-ai-language.spec.ts` | AI generation and Q&A flows, retry, language sent to the API |
| `e2e/shared-list.spec.ts` | list id in the URL, switching lists, copy link |
| `e2e/reminders-ui.spec.ts`, `api/reminders.spec.ts` | Telegram reminder: footer control and dialog; linking, webhook and daily run on the server side |
| `api/api-validation.spec.ts`, `api/api-photo-cache.spec.ts` | API input validation and photo cache headers |

How it is built:
- a fixture with an **in-memory fake backend**, so tests are fast, deterministic and independent of each other;
- a **frozen clock** for date-dependent logic (watering and fertilizing due dates);
- page objects per UI component in [`tests/pages/`](tests/pages/) (`App` composes them), with role-based locators and `data-testid` where there is no accessible name;
- `@smoke` tags for a quick post-deploy check;
- ESLint (typescript-eslint, eslint-plugin-playwright) and strict TypeScript checks.

Test code was written with Claude Code assistance; test design, review and maintenance are mine.

### Project structure

```
tests/
├── e2e/          # UI specs (project chromium)
├── api/          # API handler specs, no browser (project api)
├── pages/        # page objects; App composes the components
├── mocks/        # FakeBackend (route mocks), FakeRedis
├── data/         # test data factories, dates, i18n labels
├── helpers/      # small shared helpers
└── fixtures.ts   # test.extend: backend, app, openApp
playwright.config.ts   # projects api and chromium, local server, retries 0
eslint.config.mjs      # lint rules for tests
tsconfig.json          # strict type check
```

### Continuous integration

[GitHub Actions](.github/workflows/tests.yml) runs on every pull request and every push to `main`: lint, type check, then the `api` project and the `chromium` project. It tests the commit itself (a local static server, API mocked), so a change is checked before it is deployed. Retries are off, so a flaky test shows up as a failure. The HTML reports are attached to each run as an artifact.

### How to run

Install once:

```bash
npm ci
npx playwright install chromium
```

| Command | What it does |
|---|---|
| `npm test` | full suite: API tests and UI tests against `index.html` from this repository (local server on port 4173) |
| `npm run test:smoke` | only tests tagged `@smoke` |
| `npx playwright test --project=api` | only the API tests (no browser) |
| `npm run test:live` | UI tests against the live site, only when started explicitly |
| `npm run test:headed` | watch the browser |
| `npm run test:report` | open the HTML report of the last run |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript type check (`tsc --noEmit`) |

`npm run test:live` checks only the code that is already deployed. Tests for a change that is not deployed yet will fail there; use `npm test` for it. To check another deployment, for example a Vercel preview: `BASE_URL=https://<preview-url> npx playwright test --project=chromium`.

The tests need no environment variables. The API needs them only when it runs for real (Vercel); see [`.env.example`](.env.example).

---

## Security testing

Full report: [`docs/Security_Findings.md`](docs/Security_Findings.md).

| ID | Finding | Severity |
|---|---|---|
| SEC-001 | Content Security Policy header is not set | Medium |
| SEC-006 | API routes have no server-side input validation or limits (code review) | Medium |
| SEC-003 | Missing anti-clickjacking header | Low |
| SEC-004 | Subresource Integrity missing on external resources | Low |
| SEC-005 | `X-Content-Type-Options` header missing | Low |
| SEC-007 | List id has low entropy, no rate limiting (code review) | Low |
| SEC-008 | Photo URL put into `<img src>` without a client-side check (CodeQL) | Low, fixed in code |
| SEC-002 | CORS on a static asset (the API itself is not affected) | Info |

Checked without findings: stored and reflected XSS in all user-entered fields and in the AI answer, XSS through the `?id=` parameter, prompt-injection attempts against the AI endpoints, HSTS, CORS on the API.

---

## Bug reports

| ID | Summary | Status |
|---|---|---|
| BR-001 | Unclear fertilizing checkbox label | Fixed |
| BR-002 | Bulk-select not reachable in Caretaker mode | Closed (not reproducible) |
| BR-003 | AI replies ignore the selected UI language | Fixed, covered by tests |
| BR-004 | AI response inserted as raw JSON into the instructions field | Open ([details](docs/Security_Findings.md)) |
| BR-005 | Oversized "Add plant" icon (1.09 MB shown at 36×36 px) | Open |

---

## Scope covered

- shared list behavior via URL `id`
- plant list and detail view
- add / edit / delete plant flows
- watering and fertilizing logic
- status filtering by badge
- fertilizing calendar (monthly highlight view, forecasted dates)
- bulk-select mode, select all, bulk actions with undo
- reorder mode via a dedicated drag handle
- Caretaker mode
- photo upload and before/after comparison
- header, footer and layout stability across modes and viewports
- UI language switcher (Ukrainian / English), English version of plant name and instructions
- AI-generated care instructions and plant problem Q&A, output in the selected language
- shared access and synchronization limitations
- security: XSS, response headers, API input handling, AI prompt injection

---

## Repository structure

```
.
├── docs/
│   ├── Functional_Requirements_v2_0.md      # content version 2.1
│   ├── Feature_Requirements_v1.2.md         # header, language switcher, footer
│   ├── Feature_Requirements_v2.1.md         # status filters, fertilizing calendar, reorder
│   ├── Feature_Requirements_v3.0.md         # Select All
│   ├── Feature_Requirements_v3.1.md         # English version of plant name and instructions
│   ├── Feature_Requirements_v3.2.md         # Daily watering reminder (Telegram bot)
│   ├── Test_Plan.md                         # v2.4
│   ├── Check_List.md                        # v2.4
│   ├── Bug_reports.md
│   ├── Security_Findings.md
│   ├── Accessibility_Audit.md
│   ├── Accessibility_Bug_Reports.md
│   └── Telegram_Setup.md                    # one-time setup of the reminder bot
├── .github/workflows/tests.yml              # CI: lint, type check, Playwright on every PR and push to main
├── tests/                                   # Playwright suite (see Project structure above)
├── assets/screenshots/                      # evidence for bug reports
├── index.html, api/, vercel.json            # application under test
├── playwright.config.ts, eslint.config.mjs, tsconfig.json, package.json
├── .env.example                             # API environment variables (names only, no values)
└── README.md
```

Planned: a detailed test-case document (`test-cases`) matching the v2.4 scope, and live-API checks of input validation on a separate test list.

---

## Skills demonstrated

**Analysis and design:** requirements analysis, reverse engineering of product behavior, traceability from requirement to test, risk-based test planning, test design (equivalence classes, boundaries, state transitions, decision tables).
**Manual testing:** exploratory and regression testing, checklist design, localization testing, bug reporting.
**Automation:** Playwright, TypeScript, API mocking, fixtures and page objects, deterministic time, smoke tagging, test-quality checks (tests must fail without the fix), AI-assisted test authoring with human review.
**Security:** OWASP-based review, XSS and prompt-injection testing, HTTP header analysis, API input-validation review, OWASP ZAP.

---

## Notes

- The QA artifacts reflect the app version analyzed at the time of documentation and are versioned alongside feature updates.
- Requirements were derived from actual implemented behavior, including current limitations.
- This repository is a QA portfolio project, not a product development repository. The application source is included so that the tests can be reproduced.

*Last updated: 2026-12-09*
