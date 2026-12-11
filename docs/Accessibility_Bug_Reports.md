# Accessibility Bug Reports
## LeafLOG Web Application

Bug reports from the accessibility audit ([`Accessibility_Audit.md`](Accessibility_Audit.md), 2026-12-05, WCAG 2.2 AA). One report per finding, same numbering: `BR-A11Y-001` = `A11Y-001`. Other bug reports are in [`Bug_reports.md`](Bug_reports.md).

**Site:** https://leaf-log-six.vercel.app/ (open any list that has plants)  
**Priority:** P1 blocks the core flow for some users, P2 clear barrier with a workaround, P3 minor

| ID | Title | Priority | Status |
|---|---|---|---|
| BR-A11Y-001 | Plant cards cannot be focused or opened with the keyboard | P1 | Open |
| BR-A11Y-002 | Detail, form and calendar overlays are not accessible dialogs | P1 | Open |
| BR-A11Y-003 | Plants can be reordered only by dragging | P1 | Open |
| BR-A11Y-004 | Photo thumbnails and comparison images have no `alt` | P1 | Open |
| BR-A11Y-005 | Date input in the quick-mark popover has no label | P1 | Fixed (generic name) |
| BR-A11Y-006 | Mode toggles and filter chips do not expose their state | P2 | Open |
| BR-A11Y-007 | Text colour contrast is below 4.5:1 | P2 | Open |
| BR-A11Y-008 | "New plant" button: visible text is not in the accessible name | P2 | Fixed |
| BR-A11Y-009 | No level-one heading, heading levels are skipped | P2 | Open |
| BR-A11Y-010 | Status messages are not announced to screen readers | P2 | Open |
| BR-A11Y-011 | Overlays and toast are outside landmarks, no `header` landmark | P3 | Open |
| BR-A11Y-012 | Animations ignore `prefers-reduced-motion` | P3 | Open |

---

## BR-A11Y-001 Plant cards cannot be focused or opened with the keyboard

**Status:** Open. **WCAG:** 2.1.1, 4.1.2.

### Summary
A plant card is a `div` with a click handler. It has no `tabindex` and no role, so a keyboard user cannot open a plant.

### Steps to Reproduce
1. Open a list with plants.
2. Press Tab repeatedly from the top of the page.
3. Press Enter.

### Actual Result
- The focus goes through the header buttons, legend chips and footer links and never lands on a card
- Enter does nothing

### Expected Result
- Every card is in the tab order, has a role and a name, and Enter or Space opens the plant

---

## BR-A11Y-002 Detail, form and calendar overlays are not accessible dialogs

**Status:** Open. **WCAG:** 2.1.1, 2.4.3, 4.1.2.

### Summary
The plant detail, the add/edit form and the fertilizing calendar are plain overlays, not dialogs. The Telegram reminder dialog works correctly and can be used as the reference.

### Steps to Reproduce
1. Open the plant detail (or click **"Add plant"** ("Додати рослину"), or **"Fertilizing Calendar"** ("Календар підживлення")).
2. Check where the focus is, press Tab, then press Escape.

### Actual Result
- No `role="dialog"`, `aria-modal` or accessible name
- The focus stays on the page behind the overlay
- Tab reaches the page behind the overlay
- Escape does not close the overlay

### Expected Result
- The overlay is announced as a dialog with a name, the focus moves into it, Tab stays inside, Escape closes it and the focus returns to the button that opened it

---

## BR-A11Y-003 Plants can be reordered only by dragging

**Status:** Open (code review). **WCAG:** 2.1.1, 2.5.7.

### Summary
In reorder mode the only way to change the order is to drag a card by its handle (`☰`, a `div`).

### Steps to Reproduce
1. Click **"Reorder"** ("Змінити порядок").
2. Try to move a plant using only the keyboard.

### Actual Result
- No button or key moves a card; the handle cannot be focused

### Expected Result
- Each card has "Move earlier" / "Move later" controls (or arrow keys on a focusable handle) and the new position is announced

---

## BR-A11Y-004 Photo thumbnails and comparison images have no `alt`

**Status:** Open. **WCAG:** 1.1.1.

### Summary
Images in the plant gallery and in the photo comparison have no `alt` attribute.

### Steps to Reproduce
1. Open a plant that has two or more photos.
2. Inspect the gallery thumbnails (`.gthumb > img`) and the active photo.
3. Click **"Compare before/after photos"** ("Порівняти фото до/після") and inspect the images in `.compare-col`.

### Actual Result
- 2 images in the detail and 4 in the comparison have no `alt` (axe rule `image-alt`, critical)

### Expected Result
- Each image has a meaningful `alt`, for example "Photo of Monstera, 1 June 2026"

---

## BR-A11Y-005 Date input in the quick-mark popover has no label

**Status:** Fixed 2026-12-08 (generic name). **WCAG:** 3.3.2, 4.1.2.

**Fix:** `#datePopoverInput` gets a localized accessible name through `data-i18n-aria="datePopoverAria"`: "Date" in the English UI, "Дата" in the Ukrainian UI. Verified with `toHaveAccessibleName('Date')` and `toHaveAccessibleName('Дата')`; the `DatePopover` page object finds the input by this name, so watering and fertilizing tests keep checking it.

**Not done:** the name is generic. It does not follow the recommendation of a per-action name ("Date of watering" / "Date of fertilizing"), because one input serves watering, fertilizing and bulk actions and a per-action name needs a change in `openDatePopover` (application logic). This, the popover role and moving the focus remain a separate proposal.

### Summary
In caretaker mode the "Watered" / "Fertilized" popover contains a date input without a label.

### Steps to Reproduce
1. Click **"Caretaker mode"** ("Режим доглядача").
2. Click **"Watered"** ("Полито") on a card.
3. Inspect `#datePopoverInput`.

### Actual Result
- The input has no `<label>` and no `aria-label` (axe rule `label`, critical)
- The popover has no role or name, and the focus is not moved into it

### Expected Result
- The input is labelled ("Date of watering" / "Date of fertilizing"), the popover is a dialog and the focus moves to the input

---

## BR-A11Y-006 Mode toggles and filter chips do not expose their state

**Status:** Open (code review). **WCAG:** 4.1.2.

### Summary
Toggle buttons change the screen but do not tell assistive technology whether they are on.

### Steps to Reproduce
1. Inspect the buttons **"Caretaker mode"** ("Режим доглядача"), **"Select multiple"** ("Відмітити кілька"), **"Reorder"** ("Змінити порядок") and the five legend chips.
2. Switch each one on and off.

### Actual Result
- No `aria-pressed` on any of them
- In bulk-select mode the checked state of a card is a `div` with `✓` text

### Expected Result
- `aria-pressed="true|false"` on toggles and chips; card selection exposed as a checked state

---

## BR-A11Y-007 Text colour contrast is below 4.5:1

**Status:** Open. **WCAG:** 1.4.3.

### Summary
Grey secondary text and the four status chips do not meet the minimum contrast. axe reports 13–22 elements per screen.

### Steps to Reproduce
1. Run axe (or Lighthouse) on the main screen, the form and the detail view.
2. Check the rule `color-contrast`.

### Actual Result
- `#84807a` on `#ffffff` is 3.92:1 (card captions, form labels, calendar weekdays, footer tagline); on `#f6f5f1` it is 3.59:1
- Chips: "Watered" 3.88:1, "Water" 3.97:1, "Needs fertilizer" 3.77:1, "Don't fertilize" 4.41:1

### Expected Result
- At least 4.5:1 for all text. Suggested: muted text `#6b6761` (5.6:1 on white); chip text `#4f6f2a`, `#7a6a1f`, `#7d4560`, `#555555`

---

## BR-A11Y-008 "New plant" button: visible text is not in the accessible name

**Status:** Fixed (2026-12-09). **WCAG:** 2.5.3.

### Summary
The header button shows "New plant" ("Нова рослина") but its accessible name is "Add plant" ("Додати рослину"). The same applies to the button in the empty state.

### Steps to Reproduce
1. Inspect `#addPlantBtn` (desktop width): visible text and `aria-label`.
2. Use voice control: say "click New plant" (or "click Нова рослина" in the Ukrainian UI).

### Actual Result
- The visible text is not part of the accessible name; the voice command does not find the button (axe rule `label-content-name-mismatch`)

### Expected Result
- The accessible name contains the visible text (remove the `aria-label` where the text is visible; keep it only on the icon-only mobile button)

### Fix (2026-12-09)
The localized `aria-label` (`addPlantAria`) of `#addPlantBtn` and `#addFirstPlantBtn` was changed to the visible text: "New plant" / "Нова рослина". The label is kept, so the icon-only mobile variant has the same name. Approved by the product owner on 2026-12-09.

---

## BR-A11Y-009 No level-one heading, heading levels are skipped

**Status:** Open. **WCAG:** 1.3.1, 2.4.6.

### Summary
The main screen has no headings. In the plant detail the heading goes from `h2` straight to `h4`.

### Steps to Reproduce
1. Open the main screen and list the headings (axe rule `page-has-heading-one`).
2. Open a plant detail and check the heading order (axe rule `heading-order`).

### Actual Result
- No `h1` on the page (the logo is an image inside a button)
- `h2` (plant name) is followed by `h4` ("Watering" / "Полив")

### Expected Result
- One `h1` for the page, dialog titles as `h2`, sections as `h3`, no skipped levels

---

## BR-A11Y-010 Status messages are not announced to screen readers

**Status:** Open (code review). **WCAG:** 4.1.3.

### Summary
The page has no live regions. The undo toast and the status line in the reminder dialog appear without being announced.

### Steps to Reproduce
1. Select several plants in bulk mode and apply an action: the undo toast appears.
2. Open the Telegram reminder dialog, click **"Continue"** ("Продовжити"): the status changes while waiting.
3. Check for `role="status"`, `role="alert"` or `aria-live` in the DOM.

### Actual Result
- None of these attributes exist; a screen reader says nothing when the toast or the status changes

### Expected Result
- `role="status"` on the toast and on the dialog status line

---

## BR-A11Y-011 Overlays and toast are outside landmarks, no `header` landmark

**Status:** Open. **WCAG:** 1.3.1 (best practice).

### Summary
Only `main` and `footer` landmarks exist. Overlays, the date popover and the toast are outside any landmark.

### Steps to Reproduce
1. Run axe on the main screen and on the calendar screen.
2. Check the rule `region`.

### Actual Result
- 1 element on the main screen and up to 36 on the calendar screen are outside landmarks; no `header` landmark

### Expected Result
- Page content is inside landmarks; dialogs have `role="dialog"` (fixed together with BR-A11Y-002)

---

## BR-A11Y-012 Animations ignore `prefers-reduced-motion`

**Status:** Open (code review). **WCAG:** 2.3.3 (AAA), best practice.

### Summary
Cards lift on hover and several elements use transitions; there is no reduced-motion rule.

### Steps to Reproduce
1. Turn on "Reduce motion" in the operating system.
2. Hover over a plant card.

### Actual Result
- The card still moves (`transform: translateY(-2px)`) and transitions still run

### Expected Result
- With reduced motion on, transforms and transitions are removed or minimal
