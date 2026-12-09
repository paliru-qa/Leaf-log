# Accessibility Audit
## LeafLOG Web Application

**Date:** 2026-12-05  
**Application Under Test:** LeafLOG, current `main` (served locally, API mocked)  
**Standard:** WCAG 2.2, level AA  
**Scope:** main screen (Ukrainian, English, desktop 1100 px, mobile 390 px, empty list), plant detail, add/edit form, photo comparison, fertilizing calendar, bulk-select mode, reorder mode, caretaker mode with the date popover, Telegram reminder dialog  
**Methods:** automated scan with axe-core 4 (rules `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) on 13 screen states; Lighthouse accessibility score; scripted keyboard checks with Playwright (tab order, Enter on cards, dialog behaviour, Escape, focus handling, focus indicators, target size, reflow at 320 px, page structure); code review of `index.html`  
**Severity scale:** Critical — a user cannot complete a core task; High — a task is blocked or very hard in some situations; Medium — a clear barrier or violation with a workaround; Low — best practice, small impact

Findings marked **(code review)** come from reading the source and were not tested with assistive technology.

---

## Summary

Bug reports for these findings: [`Accessibility_Bug_Reports.md`](Accessibility_Bug_Reports.md).

Lighthouse gives the main screen **95 / 100**. This number is misleading: the most serious problems (A11Y-001 to A11Y-003) are keyboard problems, and automated tools do not detect them. A user who cannot use a mouse cannot open a plant, cannot use dialogs properly and cannot reorder plants.

| ID | Title | WCAG | Severity | Found by |
|---|---|---|---|---|
| A11Y-001 | Plant cards cannot be reached or opened with the keyboard | 2.1.1, 4.1.2 | Critical | Keyboard check |
| A11Y-002 | Detail, form and calendar overlays are not accessible dialogs | 2.1.1, 2.4.3, 4.1.2 | High | Keyboard check |
| A11Y-003 | Reordering is possible only by dragging | 2.1.1, 2.5.7 | High | Code review |
| A11Y-004 | Photo thumbnails and comparison images have no `alt` | 1.1.1 | High | axe |
| A11Y-005 | Date popover input has no label (fixed 2026-12-08, generic name) | 3.3.2, 4.1.2 | High | axe |
| A11Y-006 | Mode toggles and filter chips do not expose their state | 4.1.2 | Medium | Code review |
| A11Y-007 | Insufficient colour contrast (muted text, status chips) | 1.4.3 | Medium | axe |
| A11Y-008 | Visible text of "New plant" is not part of its accessible name (fixed 2026-12-09) | 2.5.3 | Medium | axe |
| A11Y-009 | No level-one heading; heading levels are skipped | 1.3.1, 2.4.6 | Medium | axe |
| A11Y-010 | Status messages (undo toast, reminder status) are not announced | 4.1.3 | Medium | Code review |
| A11Y-011 | Overlays and the toast are outside landmarks; no `header` landmark | 1.3.1 (best practice) | Low | axe |
| A11Y-012 | Animations ignore `prefers-reduced-motion` | 2.3.3 (AAA), best practice | Low | Code review |

Checks without findings are in [Checks without findings](#checks-without-findings). What was not tested is in [Not covered](#not-covered).

---

## A11Y-001. Plant cards cannot be reached or opened with the keyboard

**Severity:** Critical  
**WCAG:** 2.1.1 Keyboard (A), 4.1.2 Name, Role, Value (A)

**Steps**
1. Open a list that has plants.
2. Press Tab repeatedly, starting from the top of the page.
3. When a card is focused (or when the focus moves through the page), press Enter.

**Expected:** each plant card is in the tab order, has a role and a name, and Enter or Space opens the plant.  
**Actual:** the focus goes through the header buttons, legend chips and footer links and then leaves the page. No card is ever focused. Enter on a card does nothing. In the page source a card is a `div` with a click handler, without `tabindex` or `role`.

**Impact:** the core action of the app (open a plant, mark it, edit it) is not possible without a mouse or touch. A screen reader announces the card as plain text, not as something to activate.

**Recommendation:** make the card name a real `button` (or give the card `role="button"` with `tabindex="0"` and Enter/Space handlers). In caretaker mode the card contains the "Watered" and "Fertilized" buttons, so the card itself should not be a button that contains buttons: use a button on the plant name that covers the card (stretched link pattern). In bulk-select mode the card must expose its checked state (see A11Y-006).

---

## A11Y-002. Detail, form and calendar overlays are not accessible dialogs

**Severity:** High  
**WCAG:** 2.1.1 Keyboard (A), 2.4.3 Focus Order (A), 4.1.2 Name, Role, Value (A)

**Steps**
1. Open the plant detail (by mouse), the add-plant form or the fertilizing calendar.
2. Check the focus, press Tab, press Escape.

**Expected:** the overlay has `role="dialog"`, `aria-modal="true"` and a name; the focus moves into it; Tab stays inside; Escape closes it; the focus returns to the element that opened it.  
**Actual (detail, form, calendar):**
- no `role="dialog"`, no `aria-modal`, no accessible name;
- the focus is not moved into the overlay (it stays on the page behind: `body` or the opening button);
- Escape does not close the overlay (the app has no keyboard handler other than the reminder dialog);
- the page behind the overlay stays reachable and readable by a screen reader.

The Telegram reminder dialog behaves correctly in all five points and can serve as the reference.

**Impact:** a keyboard user who opens a dialog is lost behind it. A screen reader user is not told a dialog opened.

**Recommendation:** one shared helper for all overlays: role, `aria-modal`, `aria-labelledby`, move focus in, trap Tab, close on Escape, return focus. Mark the page behind `inert` while an overlay is open.

**Risk to note:** these overlays interact with drag and drop, filters and the photo lightbox. The photo comparison overlay, the lightbox and the date popover use the same pattern; their keyboard behaviour was not tested separately.

---

## A11Y-003. Reordering is possible only by dragging (code review)

**Severity:** High  
**WCAG:** 2.1.1 Keyboard (A), 2.5.7 Dragging Movements (AA)

In reorder mode each card gets a drag handle (`☰`, a `div`). The only way to change the order is to drag it with a pointer. There is no button or key to move a card up, down, left or right.

**Impact:** keyboard, switch and some touch users cannot change the order of plants.

**Recommendation:** add "Move earlier" / "Move later" buttons to each card in reorder mode (or arrow keys on a focusable handle), and announce the new position.

---

## A11Y-004. Photo thumbnails and comparison images have no `alt`

**Severity:** High (axe: critical)  
**WCAG:** 1.1.1 Non-text Content (A)

**Where:** gallery thumbnails in the plant detail (`.gthumb > img`, the active photo) and the two images in the photo comparison (`.compare-col > img`): 2 elements in the detail, 4 in the comparison.  
**Actual:** the `img` elements have no `alt` attribute at all, so a screen reader may read the file name or data URL.  
**Recommendation:** meaningful text, for example "Photo of Monstera, 1 June 2026"; `alt=""` only for purely decorative copies. The card photo already uses the plant name as `alt`.

---

## A11Y-005. Date popover input has no label

**Severity:** High (axe: critical)  
**WCAG:** 3.3.2 Labels or Instructions (A), 4.1.2 Name, Role, Value (A)

**Where:** caretaker mode, "Watered" / "Fertilized" button, the popover with `<input type="date" id="datePopoverInput">` and a button "OK".  
**Actual:** the date input has no label or `aria-label`. The popover has no role or name, and the focus is not moved to it.  
**Recommendation:** add a label ("Date of watering" / "Date of fertilizing", depending on the action), give the popover `role="dialog"` and move the focus to the input.

**Status (2026-12-08):** the input now has a localized accessible name, "Дата" / "Date" (`data-i18n-aria="datePopoverAria"`), verified with `toHaveAccessibleName` in both UI languages. The name is generic, not per action as recommended above; per-action names, the dialog role and focus handling remain open as a separate proposal.

---

## A11Y-006. Mode toggles and filter chips do not expose their state (code review)

**Severity:** Medium  
**WCAG:** 4.1.2 Name, Role, Value (A)

The buttons "Caretaker mode", "Select multiple", "Reorder" and the five legend chips (filters) change the screen but have no `aria-pressed`. A screen reader user cannot tell whether a mode or a filter is on. The same applies to the selected state of a card in bulk-select mode and to the "checked" box, which is a `div` with `✓` text.

**Recommendation:** `aria-pressed="true|false"` on toggles and chips; `aria-checked` or a real checkbox for card selection.

---

## A11Y-007. Insufficient colour contrast

**Severity:** Medium  
**WCAG:** 1.4.3 Contrast (Minimum) (AA)

axe reports 13 to 22 elements per screen. The causes are a few colours used in many places:

| Colour pair | Ratio | Needed | Where |
|---|---|---|---|
| `#84807a` on `#ffffff` | 3.92:1 | 4.5:1 | card captions ("Water every 7 days"), form labels, calendar weekdays, "Edit" and "Room" labels, footer tagline |
| `#84807a` on `#fbfaf7` | 3.76:1 | 4.5:1 | empty-state text |
| `#84807a` on `#f6f5f1` | 3.59:1 | 4.5:1 | detail headings ("Instructions") |
| `#5c8136` on `#e0f5c8` | 3.88:1 | 4.5:1 | chip "Watered" |
| `#8e7a26` on `#fff9d2` | 3.97:1 | 4.5:1 | chip "Water" |
| `#9c546f` on `#f4cfda` | 3.77:1 | 4.5:1 | chip "Needs fertilizer" |
| `#656565` on `#e0e0e0` | 4.41:1 | 4.5:1 | chip "Don't fertilize" |

**Recommendation:** one change of the muted text colour fixes most findings, for example `#6b6761` (5.6:1 on white, 5.2:1 on `#f6f5f1`). Darker chip text, for example `#4f6f2a` (5.0:1), `#7a6a1f` (5.1:1), `#7d4560` (5.1:1), `#555555` (5.7:1). The status is also written as text on the chips, so colour is not the only signal (this is fine).

---

## A11Y-008. Visible text of "New plant" is not part of its accessible name

**Severity:** Medium (axe: serious)  
**WCAG:** 2.5.3 Label in Name (A)

The header button shows "New plant" ("Нова рослина") but its `aria-label` is "Add plant" ("Додати рослину"). Same for the button in the empty state. A voice control user who says "click New plant" will not activate it.

**Recommendation:** remove the `aria-label` on buttons that have visible text (the visible text is the name), or make the label start with the visible text. The `aria-label` is needed only on the mobile icon-only variant.

**Status (2026-12-09):** fixed. The localized label `addPlantAria` now equals the visible text: "Нова рослина" / "New plant" (was "Додати рослину" / "Add plant"). The `aria-label` stays, so the mobile icon-only header button keeps the same name. Verified with `toHaveAccessibleName` on `#addPlantBtn` and `#addFirstPlantBtn` in the Ukrainian and English UI, at desktop and mobile width.

---

## A11Y-009. No level-one heading; heading levels are skipped

**Severity:** Medium  
**WCAG:** 1.3.1 Info and Relationships (A), 2.4.6 Headings and Labels (AA)

The main screen has no headings at all (the logo is an image inside a button). In the detail view the plant name is `h2` and the next heading is `h4` ("Watering").

**Recommendation:** an `h1` for the page (can be visually hidden, for example "LeafLOG: plant care"), dialog titles as `h2`, sections as `h3`.

---

## A11Y-010. Status messages are not announced (code review)

**Severity:** Medium  
**WCAG:** 4.1.3 Status Messages (AA)

The page has no live regions (`aria-live`, `role="status"`, `role="alert"`). The undo toast (a message about the bulk change with an "Undo" button) appears for a few seconds and is not announced. The reminder dialog changes from "waiting" to "done" without an announcement.

**Recommendation:** `role="status"` on the toast and on the dialog's status line. For the toast, also make sure the Undo button can be reached before the toast disappears.

---

## A11Y-011. Overlays and the toast are outside landmarks; no `header` landmark

**Severity:** Low (best practice)  
**WCAG:** 1.3.1 (best practice rule `region`)

The page has one `main` and one `footer`, but no `header`; all overlays, the date popover and the toast sit outside any landmark (axe: up to 36 elements on the calendar screen). Fixed together with A11Y-002 if dialogs get `role="dialog"`.

---

## A11Y-012. Animations ignore `prefers-reduced-motion` (code review)

**Severity:** Low  
**WCAG:** 2.3.3 Animation from Interactions (AAA); best practice

Cards lift on hover and several elements use transitions; there is no `@media (prefers-reduced-motion: reduce)` rule. The motion is small, so the impact is low.

---

## Small fixes outside the findings (2026-12-08)

- The "Ask AI" question field (`#questionInput`) had a name only from its placeholder, which disappears while typing. It now has a localized name, "Питання про рослину" / "Question about the plant" (`data-i18n-aria="questionAria"`).
- The month buttons of the fertilizing calendar were named "‹" and "›", so a screen reader read the symbols. They are now "Попередній місяць" / "Previous month" and "Наступний місяць" / "Next month" (`fertCalPrevAria`, `fertCalNextAria`).

Both verified with `toHaveAccessibleName` in the Ukrainian and English UI.

---

## Checks without findings

| Check | Result |
|---|---|
| Page language | `lang` is set (`uk`) and changes with the language switcher |
| Page title | Present and meaningful |
| Zoom | The viewport meta does not block zooming |
| Reflow | No horizontal scroll at 320 px width (WCAG 1.4.10) |
| Target size | All 16 controls on the main screen are at least 24 × 24 px (WCAG 2.5.8). None reaches 44 × 44 px (AAA) |
| Focus indicator | All 16 focusable controls on the main screen have an outline or shadow when focused (checked by computed style, not judged visually on every screen) |
| Language switcher | A native `select` with an accessible name; works with keyboard and screen reader |
| Telegram reminder dialog | `role="dialog"`, `aria-modal`, label, focus moved in, Tab stays inside, Escape closes, focus returns |
| Form labels | Labels are present for the plant form fields (axe) |
| Card photos | The card photo uses the plant name as `alt` |
| Status shown by colour only | Not an issue: status chips also contain text |

---

## Not covered

- **No test with a real screen reader** (VoiceOver on iPhone, NVDA or TalkBack). Findings about names and states are based on automated rules and the DOM. This is the most valuable next step.
- Keyboard behaviour of the photo comparison overlay, the photo lightbox and the date popover (they use the same pattern as the dialogs in A11Y-002).
- Windows high contrast mode, 200% text-only zoom, dark mode.
- Only Chromium was used.
- Lighthouse was run on the empty list (no data); axe was run on lists with mocked data.
- The AI answer area and the error `alert()` messages were not checked.

## Suggested order of fixes

1. A11Y-001 (cards), A11Y-002 (dialogs), A11Y-005 (date popover): these block the core flow for keyboard users.
2. A11Y-004 (alt), A11Y-008 (label in name), A11Y-007 (contrast): small, safe changes.
3. A11Y-003 (reordering), A11Y-006 (states), A11Y-010 (live regions), A11Y-009 (headings).
4. A11Y-011, A11Y-012.

Changes to A11Y-001, A11Y-002 and A11Y-003 touch card rendering, overlays and drag and drop, which are the riskiest parts of the app. They should be done in small steps, each with tests.
