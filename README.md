# LeafLOG QA Portfolio Project

[![Tests](https://github.com/paliru-qa/Leaf-log/actions/workflows/tests.yml/badge.svg)](https://github.com/paliru-qa/Leaf-log/actions/workflows/tests.yml)
![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33?logo=playwright&logoColor=white)

End-to-end QA work on a **live web application**: requirements reverse-engineered from the product, a test plan and checklist, a Playwright automation suite, bug reports, and a security review.

**The application:** LeafLOG is a bilingual (EN/UA) plant care tracker: watering and fertilizing schedules, shared plant lists by link, a fertilizing calendar, photo before/after comparison and AI-assisted care features.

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
| How I turn a working product into requirements | [`Functional_Requirements.md`](docs/Functional_Requirements.md): the product as a whole |
| How each new feature is specified before it is built | [`Feature_Requirements.md`](docs/Feature_Requirements.md): 9 features with goals, numbered requirements and acceptance criteria |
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

**Requirements before tests, tests before code.** The English-name feature (`nameEn`, `instructionsEn`) was specified first ([Feature 8](docs/Feature_Requirements.md#feature-8-english-version-of-plant-name-and-care-instructions), IDs `LC-*` with acceptance criteria), then the Test Plan and Checklist were updated, then the feature was implemented together with 40 automated tests that trace back to those IDs.

**Found a gap between requirement and behaviour.** The requirements said AI answers follow the selected UI language, but the product always replied in Ukrainian ([BR-003](docs/Bug_reports.md)). The bug was fixed, and it is now covered by automated tests, including checks of the request sent to the backend.

**Tests that can fail.** For new features I removed the fix and confirmed that the new tests fail without it (for example 14 of 25 form tests), so a green run means something.

**Safe to run against production.** The UI suite mocks every API route (`/api/plants`, `/api/photo`, both AI endpoints, `/api/reminders`). It can run against the live site and creates no data in the real database and spends no AI quota.

**Security thinking, not only a scan.** An automated OWASP ZAP baseline was combined with manual XSS attempts (5 payloads in every text field, UA and EN, across every screen; on the live site and on a local copy with a mocked API), response-header analysis and a code review of the API. Every finding has a severity, steps and a recommendation, and each is marked as confirmed on the live site or found by code review.

---

## Test automation

Playwright + TypeScript. Test titles and comments are in English, with stable IDs (`C1`, `W2`, `A5`, `LC-027` …) that map to the checklist and requirements. The application is English-first with a Ukrainian UI as the second language, so tests run in the English UI by default and use English test data. Ukrainian appears only where the Ukrainian UI or Ukrainian content is what is being checked, always next to the English meaning, for example `"Watered" ("Полито")`.

UI specs are in [`tests/e2e/`](tests/e2e/) (Playwright project `chromium`); specs that call the API handlers directly are in [`tests/api/`](tests/api/) (project `api`, no browser).

| Spec | What it covers |
|---|---|
| `e2e/smoke.spec.ts` | the app loads, no console errors, empty state, cards, header, forms and details open, footer |
| `e2e/crud.spec.ts` | add / edit / delete plant, validation, persistence after reload |
| `e2e/watering.spec.ts` | watering and fertilizing status logic, boundary values, date popover |
| `e2e/filters.spec.ts` | status filters and empty filter state |
| `e2e/bulk.spec.ts`, `e2e/modes.spec.ts`, `e2e/reorder-details.spec.ts` | bulk actions with undo, Caretaker mode, reorder, mode exclusivity, details view |
| `e2e/localization.spec.ts` | EN ⇄ UA switching across screens, default language from the browser, persistence |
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

Step-by-step guide with more options (one test by ID, UI mode, debugging, traces, common problems): [`docs/Running_Tests.md`](docs/Running_Tests.md).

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

## Accessibility

Full report: [`docs/Accessibility_Audit.md`](docs/Accessibility_Audit.md), bug reports: [`docs/Accessibility_Bug_Reports.md`](docs/Accessibility_Bug_Reports.md).

Audit against WCAG 2.2 AA: axe-core scans of 13 screen states, scripted keyboard checks with Playwright (tab order, dialogs, focus, target size, reflow at 320 px) and a code review. Lighthouse gives 95 / 100, but the most serious problems are keyboard problems that automated tools do not detect.

| Severity | Findings |
|---|---|
| Critical | A11Y-001: plant cards cannot be reached or opened with the keyboard |
| High | A11Y-002 dialogs, A11Y-003 reordering only by dragging, A11Y-004 missing `alt`; A11Y-005 date input label (fixed) |
| Medium | A11Y-006 states not exposed, A11Y-007 contrast, A11Y-009 headings, A11Y-010 status messages; A11Y-008 label in name (fixed) |
| Low | A11Y-011 landmarks, A11Y-012 reduced motion |

Fixes are made in small steps with tests, starting with the low-risk ones; changes to cards, dialogs and drag and drop are planned separately because they touch the riskiest parts of the app.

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
- status filtering through the legend chips
- fertilizing calendar (monthly highlight view, forecasted dates)
- bulk-select mode, select all, bulk actions with undo
- reorder mode via a dedicated drag handle
- Caretaker mode
- photo upload and before/after comparison
- header, footer and layout stability across modes and viewports
- UI language switcher (Ukrainian / English), English version of plant name and instructions
- AI-generated care instructions and plant problem Q&A, output in the selected language
- daily watering reminder in a Telegram bot (server side with fakes, footer control and dialog)
- shared access and synchronization limitations
- accessibility: WCAG 2.2 AA audit (axe, keyboard, code review)
- security: XSS, response headers, API input handling, AI prompt injection

---

## Repository structure

```
.
├── docs/
│   ├── Functional_Requirements.md           # the product as a whole (v3.0)
│   ├── Feature_Requirements.md              # Features 1–9 in detail, with acceptance criteria
│   ├── Test_Plan.md                         # v2.5
│   ├── Check_List.md                        # v2.5
│   ├── Bug_reports.md
│   ├── Security_Findings.md
│   ├── Accessibility_Audit.md
│   ├── Accessibility_Bug_Reports.md
│   ├── Telegram_Setup.md                    # one-time setup of the reminder bot
│   └── Running_Tests.md                     # how to run the tests manually
├── .github/workflows/tests.yml              # CI: lint, type check, Playwright on every PR and push to main
├── tests/                                   # Playwright suite (see Project structure above)
├── assets/screenshots/                      # evidence for bug reports
├── index.html, api/, vercel.json            # application under test
├── playwright.config.ts, eslint.config.mjs, tsconfig.json, package.json
├── .env.example                             # API environment variables (names only, no values)
└── README.md
```

Planned: a detailed test-case document (`test-cases`) matching the v2.5 scope, and live-API checks of input validation on a separate test list.

---

## Skills demonstrated

**Analysis and design:** requirements analysis, reverse engineering of product behavior, traceability from requirement to test, risk-based test planning, test design (equivalence classes, boundaries, state transitions, decision tables).
**Manual testing:** exploratory and regression testing, checklist design, localization testing, bug reporting.
**Accessibility:** WCAG 2.2 AA audit, axe-core, keyboard and focus testing, accessible names and roles.
**Automation:** Playwright, TypeScript, API mocking, fixtures and page objects, deterministic time, smoke tagging, test-quality checks (tests must fail without the fix), AI-assisted test authoring with human review.
**Security:** OWASP-based review, XSS and prompt-injection testing, HTTP header analysis, API input-validation review, OWASP ZAP.

---

## Notes

- The QA artifacts reflect the app version analyzed at the time of documentation and are versioned alongside feature updates.
- Requirements were derived from actual implemented behavior, including current limitations.
- This repository is a QA portfolio project, not a product development repository. The application source is included so that the tests can be reproduced.

*Last updated: 2026-12-09*
