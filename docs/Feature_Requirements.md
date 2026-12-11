# Feature Requirements
## LeafLOG

**Status:** Implemented (Features 1–9)  
**Source:** written before each feature was built, then aligned with the implemented behavior  
**Last revised:** 2026-12-09: the five feature documents (v1.2, v2.1, v3.0, v3.1, v3.2) were merged into this file; their text and requirement IDs are unchanged

Each feature has its own goal, numbered requirements and acceptance criteria. Requirement IDs have a prefix per feature, so tests, the checklist and bug reports can point to one requirement. The general product requirements are in [Functional Requirements](Functional_Requirements.md).

---

## Contents

| Feature | What it covers | ID prefixes | Status |
|---|---|---|---|
| [1. Header Layout Update](#feature-1-header-layout-update) | three-row header, stable button widths across modes | `HF-*` | Implemented |
| [2. Language Switcher (EN / UA)](#feature-2-language-switcher-en--ua) | UI language, default language, saved choice, what is not translated | `LF-*` | Implemented |
| [3. Footer](#feature-3-footer) | shared-list actions in the footer | `FF-*` | Implemented |
| [4. Status Filters](#feature-4-status-filters) | filter the list by one status with the legend chips | `FL-*` | Implemented |
| [5. Fertilizing Calendar](#feature-5-fertilizing-calendar) | monthly view of past and forecast fertilizing dates | `FC-*` | Implemented |
| [6. Reorder Mode Update](#feature-6-reorder-mode-update) | drag handle, order saved for the list | `RF-*` | Implemented |
| [7. Select All](#feature-7-select-all) | select every shown plant for a bulk action | `SA-*` | Implemented |
| [8. English Version of Plant Name and Care Instructions](#feature-8-english-version-of-plant-name-and-care-instructions) | optional English name and instructions, shown in the English UI | `LC-*` | Implemented |
| [9. Daily Watering Reminder in a Telegram Bot](#feature-9-daily-watering-reminder-in-a-telegram-bot) | one daily message with counts, linked with one tap | `PN-*`, `AC-PN-*`, `KL-PN-*` | Implemented |

## Change history

| Former document | Features | Written | Revised | Notes |
|---|---|---|---|---|
| Feature Requirements v1.2 | 1–3 | 2026-08 | 2026-10-29, 2026-11-15 | Revised to match the header layout, the language switcher and the Caretaker-mode behavior |
| Feature Requirements v2.1 | 4–6 | 2026-08 | 2026-10-29 | Revised: filters are the legend chips, not the badges on cards; the calendar trigger is an icon |
| Feature Requirements v3.0 | 7 | 2026-10-23 | | Select All |
| Feature Requirements v3.1 | 8 | 2026-11-09 | 2026-11-15 | Written before the feature; implemented 2026-11-10 in stages (form, display, tests) |
| Feature Requirements v3.2 | 9 | 2026-12-02 | 2026-12-05 | Implemented in two changes: server side (link codes, bot webhook, daily job) and the footer control with its dialog; the prerequisite security change (PN-410) is merged first. Changes made during implementation are in [Implementation notes](#implementation-notes) |

---

## Feature 1. Header Layout Update

### Goal
Improve header stability and layout consistency across modes and screen sizes.

### Requirements

**HF-001.** The top page area shall use a three-row structure:
- header row 1,
- header row 2,
- a separate filter row below the header.

**HF-002.** Header row 1 shall contain:
- the Caretaker mode toggle on the left,
- the centered site title `LeafLOG`,
- on the right: a compact language switcher and the **Add Plant** action.

**HF-003.** Header row 2 shall contain the mode/action controls (right-aligned on desktop, wrapped from the left on narrow screens).

**HF-004.** The mode/action controls in header row 2 shall include:
- Select multiple / Bulk mode
- Select all
- Change order

**HF-005.** The filter labels shall be displayed in a separate row below the header and shall not be treated as part of the header rows.

**HF-006.** In Caretaker mode, the **Add Plant** button shall remain visible but disabled (dimmed and not clickable).

**HF-007.** Disabling the Add Plant button in Caretaker mode shall not cause the centered site title or other header controls to shift position.

**HF-008.** The Add Plant button shall keep its position and size whether it is enabled or disabled.

**HF-009.** Header controls shall remain visually stable across hover, press, active, and toggle states, without changing size or position.

**HF-010.** The same header stability behavior shall apply on mobile devices. On narrow screens the Caretaker toggle and the Add Plant button are shown as icons only.

**HF-011.** The header shall remain readable and usable in normal mode, Caretaker mode, bulk-select mode, and reorder mode.

### Acceptance Criteria

**AC-H-01.** In normal mode, header row 1 displays the Caretaker toggle on the left, the centered `LeafLOG` title, and the language switcher with the Add Plant button on the right.

**AC-H-02.** In normal mode, header row 2 displays the mode/action controls (Select multiple, Select all, Change order).

**AC-H-03.** Filter labels are displayed in a separate row below the header.

**AC-H-04.** When Caretaker mode is enabled, the Add Plant button is disabled (dimmed) but stays in place, and the title and other controls do not shift.

**AC-H-05.** Header buttons and controls do not visually jump, resize, or move when hovered, pressed, or toggled on desktop or mobile.

---

## Feature 2. Language Switcher (EN / UA)

### Goal
Allow users to switch the site UI between English (the default) and Ukrainian.

### Requirements

**LF-001.** The application shall provide a compact language switcher in the right corner of header row 1.

**LF-002.** The language switcher shall be displayed as a compact toggle button labeled with the currently selected language code (`EN` or `UA`). Each click switches to the other language.

**LF-003.** Changing the selected language shall update visible UI text across the application, including:
- header controls,
- buttons,
- form labels,
- empty states,
- filter labels,
- detail view labels,
- bulk action labels,
- caretaker mode labels,
- AI section labels,
- generic system messages currently shown in the UI.

**LF-004.** The selected language shall persist after page refresh in the same browser.

**LF-005.** AI-generated care suggestions shall be returned in the currently selected language.

*Status (2026-11-04): implemented. The client sends the UI language (`lang`) to `/api/generate-instructions` and `/api/diagnose`, and the server asks the model to answer in that language (bug report BR-003, fixed).*

**LF-006.** AI answers in the plant problem/question flow shall be returned in the currently selected language.

*Status (2026-11-04): implemented. The client sends the UI language (`lang`) to `/api/generate-instructions` and `/api/diagnose`, and the server asks the model to answer in that language (bug report BR-003, fixed).*

**LF-007.** Switching the UI language shall not automatically translate user-entered plant data already stored in the list. The user can add an English version of the plant name and care instructions manually (see [Feature 8](#feature-8-english-version-of-plant-name-and-care-instructions)); the English UI shows it when it is filled.

**LF-008.** Using the language switcher shall not cause header controls to shift or resize unexpectedly.

**LF-009.** The `lang` attribute of the page shall follow the selected language (`en` / `uk`).

**LF-010.** Dates shown in the UI shall be formatted according to the selected language (e.g. «Jun 15» in English, «15 черв.» in Ukrainian).

**LF-011.** English is the default UI language. When the user has not chosen a language yet (no saved choice, see LF-004), the application shall use the first supported language in the browser's language preferences (`navigator.languages`): Ukrainian (`uk`) or English (`en`). If neither is listed, the UI shall be in English. A saved choice always wins over the browser language.

*Status (2026-12-11): implemented. Before this change Ukrainian was the default for everyone; users who never used the switcher and have a Ukrainian browser keep the Ukrainian UI.*

**LF-012.** The language list shall show the options in the order `EN`, `UA`.

**LF-013.** When the client does not send a supported language, the AI endpoints shall answer in English.

### Acceptance Criteria

**AC-L-01.** A language switcher is visible in the right corner of header row 1.

**AC-L-02.** The user can switch between English and Ukrainian.

**AC-L-03.** When English is selected, visible UI labels are displayed in English.

**AC-L-04.** When Ukrainian is selected, visible UI labels are displayed in Ukrainian.

**AC-L-05.** AI-generated care suggestions and AI answers are returned in the currently selected language.

**AC-L-06.** User-entered plant data is not auto-translated when the UI language is changed.

**AC-L-07.** The selected language remains active after page refresh.

**AC-L-08.** On the first visit, a browser with Ukrainian as its preferred supported language opens the Ukrainian UI; a browser in English or in any other language (for example German) opens the English UI.

**AC-L-09.** A saved language choice is used even when the browser language is different.

**AC-L-08.** Opening or using the language switcher does not cause header layout instability.

---

## Feature 3. Footer

### Goal
Add a lightweight footer with product identity information, shared-list actions, and stable page-end layout behavior.

### Requirements

**FF-001.** The application shall display a footer at the bottom of the page.

**FF-002.** The footer shall contain:
- copyright text,
- the product name,
- a short tagline,
- shared-list actions.

**FF-003.** The footer tagline shall be:
- English: `Care for your plants with ease`
- Ukrainian: `Доглядай за рослинами без зайвого клопоту`

**FF-004.** Footer text shall follow the currently selected UI language.

**FF-005.** The footer shall provide access to the following shared-list actions:
- **Copy share link**
- **Create your own separate list**

**FF-006.** The behavior of shared-list actions shall remain unchanged:
- **Copy share link** shall copy the current shared list URL;
- **Create your own separate list** shall generate a new separate list without modifying the current list data.

**FF-007.** The footer shall use a lightweight, brand-aligned visual style and shall not distract from the main application content.

**FF-008.** The footer shall remain readable and responsive on desktop and mobile screen sizes.

**FF-009.** When page content is shorter than the viewport height, the footer shall remain visually attached to the bottom of the screen.

**FF-010.** When page content exceeds the viewport height, the footer shall appear below the page content and shall not overlap it.

**FF-011.** The footer shall not obscure interactive content, modal content, or the bulk action bar.

### Acceptance Criteria

**AC-F-01.** A footer is visible at the bottom of the page.

**AC-F-02.** The footer displays copyright text with the product name.

**AC-F-03.** The footer displays the approved tagline in the currently selected language.

**AC-F-04.** The footer provides access to Copy share link and Create your own separate list.

**AC-F-05.** Footer content switches together with the selected UI language.

**AC-F-06.** The footer remains readable and visually stable across supported screen sizes.

**AC-F-07.** If the page contains little or no plant content, the footer remains positioned at the bottom of the viewport.

**AC-F-08.** If the page contains enough content to scroll, the footer appears after the content and does not overlap it.

---

## Feature 4. Status Filters

### Goal
Allow users to filter the main plant list by a single selected status and quickly return to the default list view.

### Requirements

**FL-001.** The status legend chips displayed in the filter row (row 3) shall act as clickable filter controls: Watered, Water, Fertilized, Fertilize (English label «Needs fertilizer»), Do not fertilize. Status badges on plant cards remain non-clickable.

**FL-002.** Clicking a filter chip shall filter the visible plant list to show only plants with that status. A plant matches if its watering status or its fertilizing status equals the selected one.

**FL-003.** Only one status filter may be active at a time.

**FL-004.** Selecting a new status filter shall clear any previously active status filter.

**FL-005.** Clicking the currently active filter chip again shall clear the filter and restore the full plant list.

**FL-006.** The active filter state shall be visually indicated.

**FL-007.** Filtering shall not modify saved plant data.

**FL-008.** Filtering shall not change plant order within the filtered result set.

**FL-009.** If no plants match the selected filter, the system shall display an empty filtered state with a message and a «Reset filter» button that clears the filter.

**FL-010.** Clicking the site title/logo shall clear any active status filter.

**FL-011.** Clicking the site title/logo shall exit Caretaker mode.

**FL-012.** Clicking the site title/logo shall return the user to the default main page showing the full plant list for the current shared list.

**FL-013.** Clicking the site title/logo shall also exit bulk-select mode and reorder mode, and close the Fertilizing Calendar if it is open.

### Acceptance Criteria

**AC-FL-01.** When the user clicks a filter chip such as `Watered`, only plants with that status are displayed.

**AC-FL-02.** When the user clicks a different filter chip, the previous filter is cleared and the new single filter is applied.

**AC-FL-03.** When the user clicks the currently active filter chip again, the filter is removed and the full plant list is shown.

**AC-FL-04.** Two status filters cannot be active at the same time.

**AC-FL-05.** Clicking the site title/logo clears the active filter and exits Caretaker, bulk-select and reorder modes.

**AC-FL-06.** After clicking the site title/logo, the user is returned to the default main list view for the current shared list.

---

## Feature 5. Fertilizing Calendar

### Goal
Provide a calendar-based sidebar view for reviewing recorded fertilizing dates and predicted next fertilizing dates for plants in the current shared list.

### Requirements

**FC-001.** The main page shall provide access to the Fertilizing Calendar from row 3 of the layout.

**FC-002.** In row 3, filter controls shall be displayed on the left and the Fertilizing Calendar trigger shall be displayed on the right.

**FC-003.** The Fertilizing Calendar trigger shall be displayed as a calendar icon button (accessible name «Fertilizing Calendar» / «Календар підживлення») styled in the same color family as the fertilizing badge.

**FC-004.** Activating the Fertilizing Calendar trigger shall open a sidebar.

**FC-005.** The sidebar shall display the Fertilizing Calendar for the current month by default.

**FC-006.** The sidebar shall contain:
- a title indicating that this is the Fertilizing Calendar,
- a month/year label,
- previous and next month navigation arrows,
- a monthly calendar grid,
- an area below the calendar for displaying plant names for a selected date.

**FC-007.** The current date shall be visually outlined in the calendar.

**FC-008.** The calendar shall highlight fertilizing-related dates using a very soft pastel tint in the same color family as the fertilizing badge.

**FC-009.** Highlighted dates shall include:
- the recorded last fertilized date for each applicable plant,
- the predicted next fertilizing date for each applicable plant.

**FC-010.** The visual intensity of a highlighted date shall increase when more plants fall on the same date.

**FC-011.** Plants shall participate in the Fertilizing Calendar only when fertilizing is enabled for that plant.

**FC-012.** When fertilizing is enabled for a plant, the plant may contribute:
- its recorded last fertilized date,
- its predicted next fertilizing date based on the saved interval.

**FC-013.** If the recorded fertilized date of a plant changes, the Fertilizing Calendar shall update accordingly:
- the previously highlighted last fertilized date may be removed,
- the previously predicted next fertilizing date may be removed,
- the new last fertilized date shall be highlighted,
- the new predicted next fertilizing date shall be highlighted.

**FC-014.** Clicking a highlighted or non-highlighted calendar date shall select it and display, below the calendar, the plant names associated with that date, each tagged as «Fertilized» (recorded date) or «Fertilize» (predicted date). Before any date is selected the area shows a hint; for a date without fertilizing the area shows an «empty» message.

**FC-015.** The Fertilizing Calendar shall be view-only and shall not allow direct editing or care actions from the sidebar.

**FC-016.** The sidebar shall support closing by:
- clicking the `X` icon in the top-right corner,
- clicking outside the sidebar,
- clicking the site title/logo.

**FC-017.** Clicking the site title/logo while the Fertilizing Calendar is open shall close the sidebar and return the user to the main list view.

**FC-018.** Calendar labels, title, and visible text shall follow the currently selected UI language.

**FC-019.** The Fertilizing Calendar shall use data only from the current shared list.

**FC-020.** If no applicable fertilizing dates exist for the displayed month, the calendar shall remain visible without highlighted dates.

### Acceptance Criteria

**AC-FC-01.** The user can open the Fertilizing Calendar from the right side of row 3.

**AC-FC-02.** The Fertilizing Calendar opens as a sidebar showing the current month.

**AC-FC-03.** The current date is visually outlined in the calendar.

**AC-FC-04.** The calendar highlights both recorded last fertilized dates and predicted next fertilizing dates.

**AC-FC-05.** Dates with more associated plants are displayed with visibly stronger tint intensity than dates with fewer associated plants.

**AC-FC-06.** If a plant’s fertilized date is changed, the old and new calendar highlights are recalculated accordingly.

**AC-FC-07.** Clicking a date can display plant names associated with that date below the calendar.

**AC-FC-08.** The Fertilizing Calendar is view-only and does not allow direct care actions.

**AC-FC-09.** The sidebar can be closed by `X`, outside click, or logo click.

**AC-FC-10.** Calendar labels follow the selected UI language.

**AC-FC-11.** The Fertilizing Calendar uses data from the current shared list only.

---

## Feature 6. Reorder Mode Update

### Goal
Improve plant reordering usability by preserving the existing tile/card layout and enabling drag-and-drop through a dedicated drag handle.

### Requirements

**RF-001.** Reorder mode shall preserve the existing tile/card view of the plant list instead of switching to a compact list layout.

**RF-002.** In reorder mode, plant cards shall remain visually recognizable by photo and plant name.

**RF-003.** In reorder mode, filter labels shall be hidden together with the Fertilizing Calendar trigger (they share one row), so the calendar is not available while reorder mode is active.

**RF-004.** Enabling reorder mode shall automatically exit Caretaker mode.

**RF-005.** Enabling reorder mode shall automatically exit bulk-select mode.

**RF-006.** In reorder mode, clicking or tapping a plant card shall not open the plant detail view.

**RF-007.** In reorder mode, each plant tile shall provide a dedicated drag handle.

**RF-008.** Reordering shall start only when the user drags the dedicated handle.

**RF-009.** Reordering shall not start when the user touches or swipes other areas of the plant tile.

**RF-010.** Standard page scrolling on mobile shall remain available outside the drag handle interaction.

**RF-011.** The system shall allow the user to change plant order by dragging a plant tile to a new position.

**RF-012.** While dragging a plant tile near the top or bottom edge of the viewport, the page shall auto-scroll in the corresponding direction.

**RF-013.** Auto-scroll during drag shall allow the user to continue moving the same tile without releasing it.

**RF-014.** The user shall be able to move a tile across long lists in one continuous drag action.

**RF-015.** After drag-and-drop is completed, the updated plant order shall be saved.

**RF-016.** The saved plant order shall persist after page refresh.

**RF-017.** Exiting reorder mode shall restore normal plant card interaction, including opening the detail view on card click.

### Acceptance Criteria

**AC-R-01.** When reorder mode is enabled, the plant list remains in tile/card view.

**AC-R-02.** Filter labels and the Fertilizing Calendar trigger are hidden while reorder mode is active.

**AC-R-03.** Caretaker mode and bulk-select mode are exited when reorder mode is enabled.

**AC-R-04.** Tapping or clicking a plant card in reorder mode does not open the detail view.

**AC-R-05.** Each plant tile shows a visible drag handle in reorder mode.

**AC-R-06.** Dragging starts only from the drag handle.

**AC-R-07.** Swiping outside the drag handle still allows normal page scrolling on mobile.

**AC-R-08.** The user can drag a plant tile to a different position.

**AC-R-09.** When the dragged tile approaches the top edge of the screen, the list auto-scrolls upward.

**AC-R-10.** When the dragged tile approaches the bottom edge of the screen, the list auto-scrolls downward.

**AC-R-11.** The user can move a plant tile from a low position to a much higher position in one continuous drag action.

**AC-R-12.** After drop, the new order is saved and remains after page refresh.

---

## Feature 7. Select All

### Goal
Allow users to select all plants currently shown in the plant list for a bulk care action without selecting each plant card individually.

### Requirements

**SA-001.** The main screen shall provide a `Select all` button next to the bulk-select mode control.

**SA-002.** Activating `Select all` shall enable bulk-select mode if it is not already active.

**SA-003.** When bulk-select mode is enabled by `Select all`, the system shall exit Caretaker mode and reorder mode if either is active.

**SA-004.** Activating `Select all` shall select every plant currently visible in the plant list.

**SA-005.** If a status filter is active, `Select all` shall select only visible plants that match the active filter. Plants hidden by the filter shall not be newly selected by this action.

**SA-006.** Activating `Select all` while bulk-select mode is already active shall add all currently visible plants to the selection without clearing plants already selected.

**SA-007.** Selected plant cards shall display the existing selected-state visual treatment, and the bulk action bar shall show the selected plant count.

**SA-008.** Selecting plants shall not apply watering or fertilizing actions or modify plant data. Bulk care actions shall remain subject to the existing action-toggle, Apply, and date-confirmation flow.

**SA-009.** The button label and associated interface text shall follow the currently selected UI language.

### Acceptance Criteria

**AC-SA-01.** Clicking `Select all` from normal mode enables bulk-select mode and selects all plants in the unfiltered list.

**AC-SA-02.** Clicking `Select all` while a status filter is active selects only plants currently visible under that filter.

**AC-SA-03.** Clicking `Select all` when some plants are already selected selects all currently visible plants and preserves the existing selection.

**AC-SA-04.** The bulk action bar displays the total number of selected plants after the action.

**AC-SA-05.** If `Select all` is used while Caretaker or reorder mode is active, bulk-select mode becomes active and the other mode is exited.

**AC-SA-06.** Selecting all plants alone does not change watering dates, fertilizing dates, or other plant data.

**AC-SA-07.** The button label is localized in English and Ukrainian.

---

## Feature 8. English Version of Plant Name and Care Instructions

### Goal
Plant data is typed by the user in one language. Lists created in the Ukrainian UI hold Ukrainian names and care instructions, which would stay in Ukrainian in the English UI (LF-007). The original (`name` / `instructions`) is whatever the user typed first, in either language. The goal is to let the user store an optional English version of the plant name and of the care instructions, and to show it automatically when the interface language is English.

Nothing is translated automatically at display time: the English text is entered by the user (manually or with the AI generation button) and stored together with the plant.

### Terms
- **Original** — the existing fields `name` and `instructions`.
- **English version** — the new optional fields `nameEn` and `instructionsEn`.
- **Display name / display instructions** — the text the interface shows for the current UI language (see LC-010 … LC-012).

### Requirements

#### Data

**LC-001.** A plant record may contain two optional fields with an English version of user-entered text: `nameEn` (plant name) and `instructionsEn` (care instructions). The existing fields `name` and `instructions` remain the original values and are used whenever no English version exists.

**LC-002.** Plants saved before this feature have no English fields and remain valid. No data migration is required.

**LC-003.** The English fields are saved and loaded together with the plant record (shared list storage and the local fallback storage), so they are visible to every user of the shared list.

**LC-004.** The Latin name and the room / location are not localized; they are shown as entered in every language.

#### Display

**LC-010.** When the UI language is Ukrainian, the system shall always show `name` and `instructions`.

**LC-011.** When the UI language is English, the system shall show `nameEn` if it is not empty (a value with only spaces counts as empty); otherwise it shall show `name`.

**LC-012.** The same rule applies to the care instructions independently of the name: `instructionsEn` if it is not empty, otherwise `instructions`.

**LC-013.** The display name and display instructions shall be used in all of the following places:

| Place | Name | Instructions |
|---|---|---|
| Plant card | name text, photo `alt` text | instructions block (visible in Caretaker mode) |
| Plant detail view | heading, main photo `alt` text | instructions block |
| Before/after comparison | plant name in the header | — |
| Fertilizing calendar | plant names listed under the selected date | — |
| Ask AI request | `name` sent to the API | — |

**LC-014.** If a plant has neither `instructions` nor `instructionsEn`, the detail view shall show the standard «no instructions yet» text in the UI language.

**LC-015.** Switching the UI language shall update every place from LC-013 without a page reload, including an open detail view, an open comparison and an open fertilizing calendar.

**LC-016.** Filtering, bulk selection, reorder and the order of plants shall not depend on the UI language or on which version of the name is shown.

#### Add / Edit form

**LC-020.** The Add/Edit form works with the version of the text that matches the UI language at the moment the form is opened. In the English UI the Plant name and Care instructions fields represent `nameEn` / `instructionsEn`. In the Ukrainian UI they represent `name` / `instructions`.

**LC-021.** The language of the form is fixed when it opens. Switching the UI language while the form is open shall not change the form fields or what they will be saved to.

**LC-022.** Edit form, Ukrainian UI: the fields are prefilled with `name` and `instructions`. Saving changes only these fields; `nameEn` and `instructionsEn` remain unchanged.

**LC-023.** Edit form, English UI: the name field is prefilled with `nameEn`, or with `name` if `nameEn` is empty; the instructions field is prefilled with `instructionsEn`, or with `instructions` if `instructionsEn` is empty. Saving writes `nameEn` / `instructionsEn` and leaves `name` / `instructions` unchanged.

**LC-024.** Edit form, English UI: a value is saved to `nameEn` only if it is not empty and differs (after trimming spaces) from `name`; otherwise `nameEn` is removed and the original is shown again. The same rule applies to `instructionsEn`. In this mode the name field is not required.

**LC-025.** Add form, Ukrainian UI: the entered values are saved to `name` / `instructions` only. Plant name is required (FR-028).

**LC-026.** Add form, English UI: Plant name is required. The entered name and instructions are saved to both the original fields and the English fields.

**LC-027.** Saving a plant in any other way (changing watering or fertilizing dates, photos, intervals, bulk actions, Caretaker quick actions, reorder) shall not remove or change `nameEn` / `instructionsEn`, except as described in LC-022 … LC-024.

**LC-028.** Deleting a plant removes its English fields together with the record.

#### Hint when the name is changed in one language

**LC-030.** In the Edit form, when the user changes the name so that the field value differs from the value it had when the form was opened, a hint shall appear directly under the Plant name field:
- English form: «This change applies to the English version only»;
- Ukrainian form: «Зміна застосується лише до української версії» ("The change applies to the Ukrainian version only").

**LC-031.** The hint shall disappear if the user returns the name to its initial value. It is not shown in the Add form. It is informational and does not block saving. No hint is shown for the care instructions.

**LC-032.** The hint text follows the language of the form (LC-021).

#### AI generation

**LC-040.** «Generate with AI» puts the result into the care instructions field of the form. In the English form the text is therefore in English (LF-005) and is saved as `instructionsEn` according to LC-023 / LC-024. The plant name sent to the API is the current value of the Plant name field.

**LC-041.** The automatic suggestion after leaving the name field (FR-177) works the same way: in the English Add form it fills the English instructions.

**LC-042.** The overwrite confirmation (FR-178) applies whenever the instructions field is not empty, including the case when the English form is prefilled with the original Ukrainian text (LC-023).

**LC-043.** Ask AI in the detail view sends the display name and the UI language (LF-006).

### Acceptance Criteria

**AC-LC-01.** A plant without English fields is shown in the English UI with its original name and instructions.

**AC-LC-02.** A plant with `nameEn` is shown with `nameEn` on the card, in the detail view, in the comparison header and in the fertilizing calendar in the English UI, and with `name` in the Ukrainian UI.

**AC-LC-03.** A plant with `instructionsEn` but without `nameEn` shows the English instructions and the original name in the English UI (fields fall back independently).

**AC-LC-04.** Switching the language with the detail view open updates the name and instructions immediately.

**AC-LC-05.** Editing a plant in the Ukrainian UI (any field) does not remove existing `nameEn` / `instructionsEn`; after reload the English version is still shown in the English UI.

**AC-LC-06.** Editing a plant in the English UI and saving a new name stores it as `nameEn`; the Ukrainian UI still shows the original name.

**AC-LC-07.** In the English Edit form the name field can be cleared and saved; the English UI then shows the original name again.

**AC-LC-08.** Opening the English Edit form and saving without changes does not create `nameEn` / `instructionsEn`.

**AC-LC-09.** Creating a plant in the English UI makes it appear with the same name in the Ukrainian UI, and the name is also stored as `nameEn`.

**AC-LC-10.** Changing the name in the Edit form shows the hint in the form's language; restoring the initial value hides it; the Add form never shows it.

**AC-LC-11.** Switching the UI language while the form is open does not change the field contents or the saved target.

**AC-LC-12.** In the English form, «Generate with AI» fills the instructions field with English text and, after Save, the text is shown in the English UI.

**AC-LC-13.** Ask AI sends the display name and `lang` of the current UI language.

**AC-LC-14.** The English versions survive a page reload and are visible when the same list is opened in another browser through the shared link.

### Known Limitations
These are recorded as KL-014 … KL-017 in Functional Requirements.

- Nothing is translated automatically; a plant without English fields shows the original in the English UI.
- Editing one language does not update the other. Only a name change shows a hint.
- Latin name and room / location are not localized.
- The English form is prefilled with the original text when no English version exists, and its language is fixed when it opens.

### Related Requirements
- Feature 2 (Language Switcher): LF-003, LF-005, LF-006, LF-007 (updated to point here).
- Functional Requirements: FR-023, FR-024, FR-028, FR-038, FR-150, FR-177, FR-178, FR-181 … FR-184, KL-014 … KL-017.

---

## Feature 9. Daily Watering Reminder in a Telegram Bot

### Goal
Today the user has to open LeafLOG to see which plants need care. The goal is to let the user turn on one short daily message in Telegram that says how many plants are waiting for water and, when relevant, for fertilizer.

The feature must be **free to run**, must **not ask the user to type any personal data** (no email, no phone, no id: the connection is made with one tap on a link) and must **not annoy**: at most one short message per day, only when there is something to do, and it can be turned off at any moment.

Telegram is used instead of browser push notifications because it works the same on Android, iPhone and desktop and does not require installing the application on the home screen.

### Out of scope (first version)
- browser push notifications (Web Push) and an installable web app; email; native mobile app
- a send time chosen by the user, time zones, quiet hours settings
- snooze, "ignored N times" auto-pause, deleting yesterday's message
- separate settings per plant or per person
- plant names inside the message
- marketing or any message that is not a care reminder
- group chats and channels; any bot conversation beyond the commands in PN-008

### Terms
- **Bot** — the LeafLOG Telegram bot.
- **Link** — the connection between one Telegram chat and one list, with the data from PN-301.
- **Link code** — a one-time random code used to create a Link (PN-004).
- **Due for watering / due for fertilizing** — a plant whose status is *Water* / *Fertilize* by FR-073, FR-075, FR-088 and FR-089.
- **W** — number of plants due for watering in the list. **F** — number of plants due for fertilizing in the list. A plant that is due for both is counted in both numbers.
- **Reminder** — the daily message described in PN-101 … PN-111.

### Requirements

#### Bot and linking

**PN-001.** The product shall have a Telegram bot created by the owner. The bot username is configured in the application settings; the bot token exists only in server environment variables.

**PN-002.** The footer shall contain a reminder control with a bell icon. It shall show whether reminders are on or off for the currently opened list (in this browser, see PN-006), have a localized accessible name and tooltip, and be reachable by keyboard.

**PN-003.** When reminders are off, activating the control shall first show a short explanation (what is sent, at most once a day, counts only, requires Telegram, how to turn it off, link to the privacy note from PN-305) and a button to continue. The link code is requested only after the user confirms, never on page load.

**PN-004.** A link code shall be random (at least 128 bits), single-use, valid for 10 minutes, and stored on the server together with the list id and the UI language at the moment of the request. After the user confirms, the application shall show a button / link to the bot with the code (`https://t.me/<bot>?start=<code>`).

**PN-005.** When the user opens the bot and presses Start, the server shall check that the code exists, is not expired and is not used; create the Link; delete the code; and reply in the stored language: *"Done! I'll send one short reminder a day, only when your plants need care. Send /stop to turn it off."* / *"Готово! Надсилатиму одне коротке нагадування на день, лише коли рослинам потрібен догляд. Щоб вимкнути, надішліть /stop."* If the code is unknown, expired or used, the bot shall reply: *"This link has expired. Open LeafLOG and turn on reminders again."* / *"Це посилання застаріло. Відкрийте LeafLOG і ввімкніть нагадування ще раз."*

**PN-006.** The browser that requested the code shall learn that the Link was created (the application checks the code status while the explanation is open and after the user returns to the page). It then stores a turn-off token (PN-403) and shows the control as "on". Another browser or device that opens the same list shows "off" until reminders are turned on there; this does not affect the existing Link.

**PN-007.** Turning reminders off from the application shall delete the Link on the server and confirm it to the user. The bot sends one last short message: *"Reminders are off."* (Ukrainian: *"Нагадування вимкнено."*) No more Reminders are sent to that chat for that list.

**PN-008.** The bot understands only these commands in a private chat:

| Command | Behaviour |
|---|---|
| `/start <code>` | creates the Link (PN-005) |
| `/start` without a code, `/help`, any other text | replies with a short help in both languages: what the bot does and how to turn it on (open LeafLOG, tap the bell in the footer) |
| `/stop` | deletes all Links of this chat and replies *"Reminders are off."* (Ukrainian: *"Нагадування вимкнено."*) in the language of the removed Link |

**PN-009.** If Telegram reports that the bot was blocked by the user or that the chat no longer exists, the server shall delete the Links of that chat.

**PN-010.** A chat may be linked to several lists (up to the limit in PN-408). Linking the same chat and list again shall not create a duplicate Link.

**PN-011.** All texts of the control, the explanation and the confirmations in the application shall exist in English and Ukrainian. The control reflects the list that is currently open. Reminders enabled for one list do not turn on reminders for another list.

**PN-012.** The application shall never ask the user to turn on reminders on its own after the user declined or turned them off. All other features of the application work as before whether reminders are on or off.

#### Schedule and content of the Reminder

**PN-101.** The Reminder is sent by a scheduled job that runs once a day at a fixed time: 07:00 UTC, which is 09:00 in Kyiv in winter and 10:00 in summer.

**PN-102.** Time zones are not supported: every user is served at the same moment. For the calculation in PN-103, "today" is the current date in the Europe/Kyiv time zone.

**PN-103.** At the moment of sending, the job shall read the current list data and determine due plants with the same rules as the application (FR-072 … FR-075, FR-087 … FR-089), including: fertilizing disabled means never due for fertilizing; a missing last watered / fertilized date means due.

**PN-104.** The Reminder is sent only if W > 0 or F > 0. If nothing is due, or the list is empty or no longer exists, nothing is sent.

**PN-105.** At most one Reminder per Link per day. If the job runs twice on the same day (for example, a repeated cron call), the second run shall send nothing.

**PN-106.** The Reminder is a plain text message with counts only, never plant names or any other plant data.

**PN-107.** The text of the Reminder depends on W and F:

| Case | English | Ukrainian |
|---|---|---|
| W > 0 and F > 0 | `{W} of your plants are thirsty, and {F} wouldn't say no to a snack too` | `{W} ваших рослинок хочуть пити, а {F} не проти ще й підживитись` |
| W > 0 and F = 0 | `{W} of your plants are thirsty` | `{W} ваших рослинок хочуть пити` |
| W = 0 and F > 0 | `{F} of your plants wouldn't mind a snack today` | `{F} ваших рослинок не проти підживитись` |

The texts contain no emoji. They are the default wording and may be refined without changing the rules.

**PN-108.** Grammar of the text shall match the number:

- English: `1 of your plants is thirsty` / `3 of your plants are thirsty`.
- Ukrainian (рослинка): the noun and the verb that follow the first number (W, or F in the fertilizer-only text) take the form of that number: `ваша рослинка хоче / не проти` for numbers ending in 1 (except 11), `ваші рослинки хочуть / не проти` for numbers ending in 2, 3, 4 (except 12, 13, 14), and `ваших рослинок хочуть / не проти` for all other numbers, including 11 … 14. The second number in the "both" text (`а {F} не проти ще й підживитись`) needs no agreement.

**PN-109.** The language of the Reminder is the UI language that was selected when the Link was created. Changing the UI language later does not change it; the user can turn reminders off and on to switch.

**PN-110.** The Reminder message has one button, "Open LeafLOG" / "Відкрити LeafLOG", that opens the list the Reminder belongs to.

**PN-111.** The message sent to a user contains nothing else: no advertising, no tips, no links other than PN-110.

#### Not annoying (summary of the rules above)

**PN-201.** One Reminder per day at most (PN-105), only when something is due (PN-104), only at the fixed morning time (PN-101), counts only in one short message (PN-106, PN-107).

**PN-202.** A plant watered or fertilized before the sending time is not counted (PN-103 reads the data at the moment of sending).

**PN-203.** Reminders can be turned off in one action from the footer (PN-007) or with `/stop` (PN-008) at any time, and the application shall not ask again (PN-012).

#### Data and privacy

**PN-301.** For each Link the server stores only: the Telegram chat id, the list id, the language (PN-109), the creation date, the date of the last Reminder, and a hash of the turn-off token (PN-403). It shall not store the Telegram username, first or last name, phone number, language code, profile data, messages received from the user, IP address or device description. Link codes are stored only until they are used or expire.

**PN-302.** The Reminder text never contains plant names or personal data (PN-106).

**PN-303.** A Link shall be deleted when the user turns reminders off in the application, sends `/stop`, or when Telegram reports that the bot is blocked or the chat does not exist (PN-009).

**PN-304.** Link data is used only to send Reminders. It is not shared with anyone and is not used for analytics or advertising. Telegram, as the delivery service, receives the message text (counts only).

**PN-305.** The explanation from PN-003 shall link to a short privacy note (Ukrainian and English) stating what is stored (PN-301), why, for how long, how to delete it (PN-007, `/stop`), and that Telegram delivers the messages.

#### Security

**PN-401.** The bot webhook endpoint shall accept only requests that carry the secret header configured for the bot. A request without it gets 401 and changes nothing.

**PN-402.** The scheduled job endpoint shall accept only requests that carry the job secret. A request without it gets 401 and sends nothing.

**PN-403.** Each Link created from the application gets a random turn-off token that is returned only to the browser that requested the code and stored there. Turning reminders off from the application requires this token. Knowing only the list URL shall not allow turning off or listing Links. (Starting reminders for a list by URL remains possible for anyone who has the URL, KL-001.)

**PN-404.** The bot token, the webhook secret and the job secret exist only in environment variables, never in the repository or in client code.

**PN-405.** The server sends requests only to the Telegram Bot API. No address is taken from user input.

**PN-406.** Code requests and webhook calls shall be validated: list id format and existence, code format, request body size. Requests that fail validation are rejected and change nothing.

**PN-407.** Rate limiting on link-code requests (per list and per client) and on bot messages from one chat.

**PN-408.** Limits: maximum number of Links per list (5), maximum number of lists per chat (3), maximum number of Links processed in one run (documented, within the hosting time limit and the free database quota). Requests over a limit are rejected with a clear message and change nothing.

**PN-409.** Error responses and bot replies shall not reveal internal details (stack traces, database messages, key names). A failure while sending to one chat shall not stop the others, and is handled according to PN-009. Sending shall respect Telegram's rate limits.

**PN-410.** *(Prerequisite.)* Before this feature is released, the input validation and limits from SEC-006 and the id strength from SEC-007 shall be implemented at least for the new endpoints, in a separate change that is merged first.

#### Non-functional

**PN-501.** The footer control shall be usable on mobile and desktop viewports and shall not shift the layout of the footer (FF requirements).

**PN-502.** The control shall be usable with a keyboard and a screen reader (visible focus, accessible name, state announced).

**PN-503.** The feature shall run within the free tiers of the hosting, the database and the Telegram Bot API.

### Acceptance Criteria

**AC-PN-01.** With reminders off, the footer shows the bell in the "off" state. Activating it shows the explanation and does not create a link code until the user continues.

**AC-PN-02.** After continuing, the button opens the bot with a code. Pressing Start creates a Link, the bot confirms in the stored language, and the application shows "on".

**AC-PN-03.** An expired, used or unknown code is rejected by the bot with the "link expired" message and creates no Link. A code is valid once.

**AC-PN-04.** Pressing Start with the same chat and list again does not create a duplicate Link.

**AC-PN-05.** Turning reminders off in the application deletes the Link; `/stop` in the bot deletes all Links of the chat; after either, the next daily run sends nothing.

**AC-PN-06.** A list with W = 3 and F = 2 produces one Reminder with the "both" text; W = 3 and F = 0 the "water only" text; W = 0 and F = 2 the "fertilizer only" text; W = 0 and F = 0 no Reminder.

**AC-PN-07.** The numbers in the text are correct for the boundaries 0, 1, 2, 4, 5, 11, 12, 21 in both languages (grammar from PN-108).

**AC-PN-08.** A plant watered in the application before the sending time is not counted. A plant with fertilizing disabled is never counted in F.

**AC-PN-09.** The job run twice on the same day sends only one Reminder per Link.

**AC-PN-10.** The Reminder language equals the UI language chosen when the Link was created, regardless of the language changed afterwards.

**AC-PN-11.** The "Open LeafLOG" button in the Reminder opens the correct list with current data.

**AC-PN-12.** A webhook request without the secret header returns 401 and changes nothing; a job request without the job secret returns 401 and sends nothing.

**AC-PN-13.** Knowing only the list URL does not allow turning off or removing a Link. Requests with an invalid list id, a malformed code or an oversized body are rejected; exceeding the limits in PN-408 is rejected.

**AC-PN-14.** When Telegram reports that the bot is blocked (403) or the chat is missing, the server deletes the Links of that chat and continues with the others.

**AC-PN-15.** The stored Link contains none of the data excluded in PN-301, and the Reminder contains no plant names.

**AC-PN-16.** The bot ignores group chats and replies to unknown text with the help message (PN-008).

**AC-PN-17.** All other application features work as before when reminders are on, off, or when Telegram is unreachable.

### Known Limitations

**KL-PN-01.** No time zone support: all users get the Reminder at the same moment (PN-101, PN-102).

**KL-PN-02.** The scheduled job on the free hosting plan runs once a day and its exact minute is not guaranteed.

**KL-PN-03.** Delivery depends on Telegram and is not guaranteed (outages, user's notification settings, muted chat).

**KL-PN-04.** The user needs a Telegram account. Telegram is a third party that delivers the message; only counts are sent.

**KL-PN-05.** The rules that decide which plants are due exist both in the browser and on the server, so a future change of FR-072 … FR-089 must be made in both places.

**KL-PN-06.** The language of the Reminder does not follow later changes of the UI language (PN-109).

**KL-PN-07.** The "on" state is remembered per browser (PN-006). Another browser or device shows "off" for a list that already has a Link, and turning it off there is possible only with `/stop` in Telegram.

**KL-PN-08.** Anyone who has the list URL can start reminders for it in their own Telegram (KL-001); they receive counts only.

### Open Questions (design stage)

Answers found during implementation are in [Implementation notes](#implementation-notes).
1. **Exact cron minute** on the free plan (KL-PN-02) and whether it affects "morning".
2. **Database budget.** Number of database commands per daily run against the free quota (PN-408).
3. **Desktop use:** whether to show a QR code next to the bot link so a phone can scan it.
4. **Where the privacy note lives** (a separate page or a dialog) and its final text.
5. **One-time setup of the bot:** creating the bot, registering the webhook with the secret header, adding the environment variables and the cron job.
6. **Later options** that are out of scope now: snooze, auto-pause for ignored reminders, user-selected time, time zones, Web Push for browsers.

### Implementation notes
- **PN-305.** The privacy note is a collapsible "What we store" / "Що ми зберігаємо" block inside the explanation dialog, not a separate page (open question 4).
- **PN-005 / PN-408.** One bot message was added: when a list already has 5 Links or a chat already has 3 lists, the bot answers "Too many reminders are linked already. Send /stop to remove some, then try again." / Ukrainian equivalent.
- **PN-406.** A link code cannot be requested for a list that has never been saved; the dialog asks the user to add a plant first.
- **PN-407.** Numbers: 10 code requests per list per hour, 20 per client per hour, 30 bot messages per chat per 10 minutes.
- **PN-408.** Up to 200 Links are processed in one daily run.
- **PN-502.** The dialog closes with Escape or the close button, keeps Tab inside, and returns focus to the footer control.
- Setup of the bot, the webhook and the environment variables: `Telegram_Setup.md`.
