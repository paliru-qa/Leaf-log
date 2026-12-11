# Functional Requirements
## LeafLOG

**Version:** 3.0  
**Status:** Final  
**Source:** reverse-engineered from the implemented application and confirmed against its behavior  
**Last revised:** 2026-12-09 (see [Revision Notes](#13-revision-notes))

This document describes the product as a whole: what it is for, what it does and the rules that hold everywhere. Each feature added after the first release has its own detailed requirements and acceptance criteria in [Feature Requirements](Feature_Requirements.md) (Features 1–9).

Requirement IDs (`FR-*`, `BR-*`, `NFR-*`, `KL-*`) are stable: tests, the checklist, bug reports and the feature requirements refer to them. Gaps in the numbering are intended: version 3.0 keeps the key requirements of the detailed version 2.1 with the same IDs and the same meaning, and summarizes the rest. The detailed version is in the git history (`docs/Functional_Requirements_v2_0.md`).

---

## Table of Contents
1. [Product Purpose](#1-product-purpose)
2. [Scope](#2-scope)
3. [Users and Roles](#3-users-and-roles)
4. [Functional Areas at a Glance](#4-functional-areas-at-a-glance)
5. [Shared Lists and Synchronization](#5-shared-lists-and-synchronization)
6. [Plant List and Plant Record](#6-plant-list-and-plant-record)
7. [Add, Edit and Delete a Plant](#7-add-edit-and-delete-a-plant)
8. [Photos and Detail View](#8-photos-and-detail-view)
9. [Watering and Fertilizing](#9-watering-and-fertilizing)
10. [Bulk Actions, Undo and Modes](#10-bulk-actions-undo-and-modes)
11. [AI Features](#11-ai-features)
12. [Rules, Quality Attributes and Limitations](#12-rules-quality-attributes-and-limitations)
13. [Revision Notes](#13-revision-notes)

---

## 1. Product Purpose

LeafLOG is a bilingual (Ukrainian / English) web application for looking after household plants. A user keeps a list of plants with photos and care instructions, sees which plants need water or fertilizer today, records care actions, and shares the same list with other people through a link.

The application allows users to:
- create and maintain a list of plants with photos and care information;
- see the watering and fertilizing status of every plant at a glance;
- record care actions for one plant or for many plants at once;
- share one list with a partner, family or a plant-sitter by URL;
- use AI to suggest care instructions and to answer questions about a plant problem;
- get a short daily reminder in Telegram.

---

## 2. Scope

### 2.1 In Scope

- shared, anonymous plant lists identified by the URL parameter `id`;
- plant list, plant cards, plant detail view;
- creating, editing and deleting plants;
- multiple photos per plant and a before/after comparison;
- watering and fertilizing schedules and statuses;
- single-plant and bulk care actions, undo of the last bulk action;
- reorder mode and Caretaker mode;
- AI care suggestions and AI plant problem Q&A;
- UI language switcher (EN / UA) and an optional English version of the plant name and care instructions;
- status filters, fertilizing calendar, header and footer;
- daily watering reminder in a Telegram bot.

### 2.2 Out of Scope

- user registration, login and accounts;
- real-time synchronization and conflict detection;
- reminders other than the daily Telegram message: browser push, e-mail, snooze, user-selected time, time zones;
- plant history timeline;
- clear-all-data action;
- seasonal (summer) schedules.

---

## 3. Users and Roles

**Primary user.** Creates the list, adds and edits plants, and records care.

**Shared user / Caretaker.** Opens the same list through the shared link. Caretaker mode gives this user a simplified screen for care actions without editing or deleting plants.

There is no authentication: anyone who has the link has the same access (KL-001).

---

## 4. Functional Areas at a Glance

| Area | What the user can do | Details |
|---|---|---|
| Shared lists | open, share and create lists by link | [Section 5](#5-shared-lists-and-synchronization), [Feature 3](Feature_Requirements.md#feature-3-footer) |
| Plant list | see plant cards with status badges, filter by status | [Section 6](#6-plant-list-and-plant-record), [Feature 4](Feature_Requirements.md#feature-4-status-filters) |
| Plant record | add, edit, delete a plant | [Section 7](#7-add-edit-and-delete-a-plant) |
| Photos and details | upload photos, compare before/after, browse plant details | [Section 8](#8-photos-and-detail-view) |
| Care | mark watering and fertilizing, see statuses and the fertilizing calendar | [Section 9](#9-watering-and-fertilizing), [Feature 5](Feature_Requirements.md#feature-5-fertilizing-calendar) |
| Bulk and modes | act on many plants, undo, reorder, Caretaker mode | [Section 10](#10-bulk-actions-undo-and-modes), [Features 6–7](Feature_Requirements.md#feature-6-reorder-mode-update) |
| AI | generate care instructions, ask about a problem | [Section 11](#11-ai-features) |
| Header and language | switch the UI language, stable header in every mode | [Features 1–2](Feature_Requirements.md#feature-1-header-layout-update) |
| English plant content | keep an English name and instructions next to the original | [Feature 8](Feature_Requirements.md#feature-8-english-version-of-plant-name-and-care-instructions) |
| Telegram reminder | one daily message with the number of plants to care for | [Feature 9](Feature_Requirements.md#feature-9-daily-watering-reminder-in-a-telegram-bot) |

---

## 5. Shared Lists and Synchronization

**FR-001.** The system shall open a plant list in the context of a specific shared list ID passed through the URL parameter `id`.

**FR-006.** If the URL `id` differs from the locally stored list ID, the system shall open the list from the URL for the current session and shall not overwrite the locally stored ID, so that the user's own list is not replaced after following a link to someone else's list.

**FR-008.** The system shall allow the user to copy a shareable link for the current list. On success the system shows a confirmation alert; if the clipboard cannot be used, the system shows a prompt with the link for manual copying.

**FR-009.** The system shall allow the user to create a new separate list after the user accepts a confirmation dialog. If the user cancels the dialog, nothing changes.

Without an `id` in the URL the application opens the list stored in the browser, or creates a new one, and writes its ID into the URL. Lists have no title and show only the data of their own ID.

**FR-164.** The application shall not provide real-time synchronization between users.

**FR-166.** Changes made by one user shall become visible to another user only after manual page refresh or reopen.

**FR-167.** If multiple users edit the same list concurrently, the effective behavior shall be last-write-wins.

**FR-180.** If the shared storage (API) is unavailable when the page loads, the list shall be read from the browser's local storage on that device. When saving, if the shared storage cannot be written, the data shall be saved in the local storage of the device and an alert shall warn that part of the changes could not be saved in the shared database (with technical details if saving a photo failed).

---

## 6. Plant List and Plant Record

**FR-013.** If the list contains no plants, the system shall display an empty state with explanatory text and an Add Plant call-to-action.

**FR-015.** Each plant card shall display the plant photo (or a placeholder), the number of photos when there are several, the plant name, the watering and fertilizing frequency, and a watering and a fertilizing status badge.

**FR-018.** Clicking a status badge on a plant card shall not trigger filtering or any other action. Filtering is performed only through the filter chips in the legend row (Feature 4, FL-001 … FL-013).

**FR-020.** In normal mode and Caretaker mode, clicking a plant card shall open the plant detail view, except when clicking card quick-action buttons.

**FR-021.** In bulk-select mode, clicking a plant card shall toggle plant selection instead of opening plant details.

**FR-022.** The system shall preserve and display the saved order of plants.

**FR-023.** Plant name (the original name, `name`) shall be required.

**FR-024.** A plant record may contain:
- one or more photos;
- Latin name;
- room / windowsill / location;
- watering interval in days;
- last watered date;
- fertilizing enabled flag;
- fertilizing interval in days;
- last fertilized date;
- care instructions;
- English version of the plant name and of the care instructions (`nameEn`, `instructionsEn`; see FR-181 and Feature 8).

Internally a plant also has an ID. The display order is the order of the records; photos are stored separately, one record per plant.

---

## 7. Add, Edit and Delete a Plant

**FR-028.** The Plant name field shall be required.

The Add and Edit forms contain all fields of the plant record (FR-024). Dates use the native date picker and default to today for a new plant. Empty intervals are saved as 7 days (watering) and 30 days (fertilizing); values below 1 are blocked by native browser validation. The form closes after saving.

**FR-036.** If the user closes the Add Plant form via Close, Cancel, or backdrop click without saving, all entered changes shall be discarded.

**FR-038.** When editing a plant, the form shall be prefilled with the current plant data. The name and care instructions fields are prefilled in the language of the interface (FR-182).

**FR-181.** A plant may have an English version of the name (`nameEn`) and of the care instructions (`instructionsEn`). In the English UI the system shall show the English version when it is not empty and the original otherwise, for each field independently. In the Ukrainian UI the original is always shown. The rule applies to plant cards, the detail view, the before/after comparison, the fertilizing calendar and the Ask AI request (Feature 8, LC-010 … LC-016).

**FR-182.** The Add/Edit form edits the version of the name and care instructions that matches the UI language at the moment the form is opened (English version in the English UI, original in the Ukrainian UI). The form language is fixed while the form is open (LC-020 … LC-026).

**FR-183.** Saving a plant shall not remove or change `nameEn` / `instructionsEn` unless they are edited in the English form. In the English form the value is stored only when it is not empty and differs from the original; otherwise the English version is removed (LC-022 … LC-028).

**FR-184.** In the Edit form, when the name is changed, a hint shall be shown under the name field saying that the change applies only to the version of the language of the form (EN: «This change applies to the English version only», UA: «Зміна застосується лише до української версії»). The hint does not block saving (LC-030 … LC-032).

**FR-046.** The system shall request confirmation before deleting a plant.

**FR-049.** Plant deletion shall not support undo.

A plant can be deleted only from the Edit form, so deletion is not available in Caretaker mode.

---

## 8. Photos and Detail View

**FR-052.** Uploaded images shall be compressed client-side before storage (JPEG, about 180 KB per photo). A plant can have several photos; there is no fixed client-side limit, but backend storage limits apply.

**FR-062.** The before/after comparison shall use:
- the first uploaded photo as the "before" image;
- the most recently uploaded photo as the "after" image.

**FR-065.** The detail view shall display the plant photos, name and Latin name, location, the watering and fertilizing sections, care instructions, the plant problem / question section, and the Watered, Fertilized and Edit actions, subject to the current mode.

**FR-172.** When the list contains more than one plant, the detail view shall provide previous/next navigation (arrow buttons on wide screens, horizontal swipe on touch devices) and a position counter «N / total». Navigation wraps around: next on the last plant opens the first one, previous on the first plant opens the last one.

Each photo is stamped with the date it was added; photos load in the background after the list is shown; the main photo opens full-screen in a lightbox.

---

## 9. Watering and Fertilizing

**FR-070.** The system shall automatically calculate watering status based on:
- current date;
- last watered date;
- watering interval.

**FR-072.** If fewer days have passed since the last watering than the configured watering interval, the status shall be Watered.

**FR-073.** If the number of days since the last watering is equal to or greater than the configured interval (the next watering date is today or has already passed), the status shall be Water.

**FR-074.** The system shall not distinguish between «due today» and «overdue»: both are displayed with the single status Water.

**FR-075.** If the last watered date is missing, the watering status shall be Water.

**FR-076.** When the user initiates a single-plant Watered action, the system shall open a date picker instead of saving immediately. The same applies to the Fertilized action. The date defaults to today, future dates cannot be selected, and the action is saved only after the date is confirmed.

**FR-083.** If fertilizing is disabled for a plant, the system shall display:
- fertilizing frequency text indicating fertilizing is not needed;
- fertilizing status as Do not fertilize.

**FR-085.** The system shall automatically calculate fertilizing status based on:
- current date;
- last fertilized date;
- fertilizing interval.

**FR-086.** The system shall support the following fertilizing statuses:
- Fertilized
- Needs fertilizer (UA: «Удобрити»)
- Do not fertilize

**FR-087.** If fewer days have passed since the last fertilizing than the configured fertilizing interval, the status shall be Fertilized.

**FR-088.** If the fertilizing due date is the current date or has already passed, the status shall be Fertilize.

**FR-089.** If the last fertilized date is missing and fertilizing is enabled, the fertilizing status shall be Fertilize.

Statuses are recalculated after every saved care action. The fertilizing calendar shows past and forecast fertilizing dates (Feature 5). The same status rules are used by the daily Telegram reminder (Feature 9).

---

## 10. Bulk Actions, Undo and Modes

**FR-103.** In bulk-select mode, the system shall allow the user to select one or more plants using checkbox-based selection behavior.

**FR-112.** No bulk changes shall be saved until the user clicks Apply and confirms the date. The Watered and Fertilized bulk actions are toggles; one confirmed date (today or earlier) is applied to all selected plants and all selected actions.

**FR-118.** If Watered is selected, or if Fertilized is selected (fertilizing always implies watering), the system shall update last watered date for all selected plants using the confirmed date.

**FR-175.** The system shall provide a «Select all» action in the header. If bulk-select mode is not active, the action enables it (exiting reorder and Caretaker modes). In every case it selects all plants currently visible in the list, taking the active status filter into account. Pressing it again does not deselect plants. (Feature 7.)

**FR-123.** The system shall support undo only for the most recent bulk action.

**FR-125.** The undo toast shall remain available for 15 seconds. Undo is lost after a page reload or another bulk action.

**FR-133.** After plant order is changed in reorder mode, the updated order shall be saved and shall persist after page refresh. (Feature 6.)

**FR-138.** In Caretaker mode, the Add Plant action shall remain visible in the header but disabled (dimmed and not clickable).

**FR-139.** In Caretaker mode, the Edit action shall be hidden in the plant detail view. Quick Watered and Fertilized actions appear directly on plant cards, and care instructions on the cards are highlighted.

**FR-143.** Caretaker mode and bulk-select mode may be active at the same time: enabling one with its own toggle shall not exit the other. Exception: the «Select all» action exits Caretaker mode when it enables bulk-select mode (see FR-175).

**FR-145.** Reorder mode is mutually exclusive with both Caretaker mode and bulk-select mode: enabling reorder exits the other two, and enabling Caretaker or bulk-select mode exits reorder. Caretaker mode and bulk-select mode are compatible (see FR-143).

**FR-146.** Caretaker mode shall not persist after page refresh.

---

## 11. AI Features

**FR-149.** A single AI request, sent together with the selected UI language, shall return:
- care instructions text;
- suggested watering interval;
- suggested fertilizing interval.

**FR-150.** AI-generated suggestions shall populate the corresponding form fields only. In the English form the generated instructions fill the English instructions field (LC-040 … LC-042).

**FR-151.** AI-generated suggestions shall not be saved automatically; they persist only if the user saves the form.

**FR-154.** AI failure shall show an alert with the error text when the action was triggered manually (Generate button), and shall fail silently when it was triggered automatically (FR-177).

**FR-177.** When a new plant is being created (not edited), the Plant name field loses focus with a non-empty value and the care instructions field is empty, the system shall automatically request AI suggestions once per opening of the form. While the request runs, the interval fields are shown in a loading state; on success the instructions and intervals are filled in as with manual generation (FR-149, FR-150).

**FR-178.** Manual AI generation with an empty plant name shall show an alert and send no request. If the instructions field is not empty, the system shall ask for confirmation before replacing it with the generated text.

**FR-158.** The AI answer to a plant problem question (Ask AI in the detail view) shall be displayed in the UI, in the language selected in the interface (Ukrainian or English). An empty question is not sent.

**FR-159.** The AI answer shall be ephemeral and shall not be stored in plant data. It is cleared when the user switches to another plant or closes the detail view.

---

## 12. Rules, Quality Attributes and Limitations

### 12.1 Business Rules

**BR-001.** Plant name is the only required form field. Exception: in the English Edit form the name may be left empty, then the original name is shown (LC-024).

**BR-002.** Shared lists are anonymous and are identified only by the `id` URL parameter.

**BR-003.** Status badges on plant cards are informational only; filtering is done through the legend chips.

**BR-004.** Missing last watered date shall be treated as watering due (status Water).

**BR-005.** Missing last fertilized date for a plant with fertilizing enabled shall be treated as fertilizing due.

**BR-006.** Fertilizing enabled is a simple boolean field and does not include seasonal or advanced care logic.

**BR-007.** Single-plant Watered and Fertilized actions always require explicit date confirmation.

**BR-008.** Bulk actions use one shared confirmed date for all selected plants and all selected actions.

**BR-009.** Selecting Fertilized in bulk mode auto-enables Watered. If the user turns Watered off again, applying still updates the last watered date (fertilizing implies watering); the action bar summary may then list only fertilizing.

**BR-010.** Plant deletion is permanent after confirmation.

**BR-011.** Undo applies only to the most recent bulk action.

**BR-012.** Undo is temporary and session-scoped.

**BR-013.** AI-generated form suggestions are not persisted unless the form is saved.

**BR-014.** Ask AI answers are temporary and are not stored in plant records.

**BR-015.** Interval inputs use fallback defaults only when empty or invalid as NaN. Values below 1 are not saved: native browser validation blocks the submission.

### 12.2 Non-Functional Requirements

**NFR-001.** The application shall work in modern desktop and mobile browsers.

**NFR-002.** The application UI shall be available in English (default) and Ukrainian. Without a saved choice the language comes from the browser (Ukrainian browsers get the Ukrainian UI, all others English, LF-011). The selected language is stored in the browser and applied to the `lang` attribute of the page.

**NFR-003.** List data shall persist across page refreshes for the same shared list ID.

**NFR-004.** The application shall use native browser date inputs for date selection.

**NFR-005.** Uploaded images shall be compressed before storage to reduce payload size.

**NFR-006.** The application shall support multiple photos per plant.

**NFR-007.** Image/photo limits may still be constrained by backend storage limits.

**NFR-008.** The application shall not provide real-time synchronization.

**NFR-009.** The application shall not provide conflict detection for concurrent edits.

**NFR-010.** The Add/Edit form closes after the save attempt completes, even if the backend save failed fully or partially; in that case a warning alert is shown (see FR-180).

**NFR-011.** In the current version, some failures such as image compression failure may not produce user-facing error feedback.

### 12.3 Known Limitations

**KL-001.** Shared access is based entirely on possession of the URL.

**KL-002.** There is no real-time sync between users.

**KL-003.** Concurrent edits follow last-write-wins behavior.

**KL-004.** Undo is available only for the latest bulk action and only for 15 seconds.

**KL-005.** Single-plant care actions cannot be undone.

**KL-006.** Plant deletion cannot be undone.

**KL-007.** Interval inputs show no custom validation messages; values below 1 are blocked only by native browser validation.

**KL-008.** The current version does not show a user-facing error if image compression fails.

**KL-009.** The Add/Edit form closes even if saving to the backend fails; the user is informed only by an alert, and the data stays in the local storage of this device only.

**KL-010.** Status badges on plant cards are not clickable; filtering is available only through the legend chips (hidden in reorder mode).

**KL-011.** The summer schedule feature is not part of the current version.

**KL-012.** The bulk action bar summary may list only «fertilizing» although the last watered date is updated as well (fertilizing implies watering).

**KL-013.** *(Resolved 2026-11-04.)* AI care suggestions and AI answers used to be always in Ukrainian. The client now sends the selected UI language to the API and the server prompts ask for that language (LF-005 / LF-006; bug report BR-003). The model is instructed, not forced: occasional wording in the other language cannot be ruled out.

**KL-014.** Nothing is translated automatically. A plant that has no English version shows the original name and instructions in the English UI (LF-007, LC-011).

**KL-015.** Editing the name or instructions in one language does not update the other language. Only a change of the name shows a hint (FR-184); there is no hint for the instructions.

**KL-016.** Latin name and room / location are not localized (LC-004).

**KL-017.** The English Edit form is prefilled with the original text when there is no English version, so it may show Ukrainian text. The form language is fixed while the form is open (LC-021, LC-023).

Limitations of the Telegram reminder (time zones, delivery, "on" state per browser) are listed in Feature 9 as KL-PN-01 … KL-PN-08.

---

## 13. Revision Notes

| Date | Version | What changed |
|---|---|---|
| 2026-10-29 | 2.0 | Detailed requirements checked against the implemented behavior; new IDs FR-169 … FR-180 |
| 2026-11-09 | 2.1 | English version of plant name and care instructions added (FR-181 … FR-184, KL-014 … KL-017) |
| 2026-12-09 | 3.0 | Rewritten as a general overview. Key requirements keep their IDs and meaning; detailed per-feature requirements moved to [Feature Requirements](Feature_Requirements.md). English plant content (Feature 8) and the Telegram reminder (Feature 9) are implemented and in scope. The detailed version 2.1 is in the git history as `docs/Functional_Requirements_v2_0.md` |
| 2026-12-11 | 3.1 | English-first: English is the default UI language, Ukrainian browsers keep the Ukrainian UI (NFR-002, LF-011 … LF-013) |
