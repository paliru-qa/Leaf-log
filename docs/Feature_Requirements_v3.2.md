# Feature Requirements v3.2
> **Status:** Draft for review (2026-12-02). Describes a feature that is **not implemented yet**. Implementation starts only after the prerequisite security PR (PN-509) is merged.

## Watering Reminders (Web Push)

---

## Feature 9. Daily Watering Reminder as a Push Notification

### Goal
Today the user has to open LeafLOG to see which plants need care. The goal is to let the user turn on one short daily notification on their phone or computer that says how many plants are waiting for water and, when relevant, for fertilizer.

The feature must be **free to run**, must **not require any personal data** from the user (no email, no phone, no account) and must **not annoy**: at most one short message per day, only when there is something to do, and it can be turned off at any moment.

### Out of scope (first version)
- email, Telegram or native mobile app notifications
- a send time chosen by the user, time zones, quiet hours settings
- snooze, "ignored N times" auto-pause, action buttons inside the notification
- separate settings per plant or per person
- plant names inside the notification
- marketing or any message that is not a care reminder
- offline mode of the application

### Terms
- **Subscription** — the browser's permission-based push address of one device for one list, plus the minimal data in PN-401.
- **Due for watering / due for fertilizing** — a plant whose status is *Water* / *Fertilize* by FR-073, FR-075, FR-088 and FR-089.
- **W** — number of plants due for watering in the list. **F** — number of plants due for fertilizing in the list. A plant that is due for both is counted in both numbers.
- **Reminder** — the one daily notification described in PN-201 … PN-211.

### Requirements

#### Application prerequisites (installable web app)

**PN-001.** The application shall provide a web app manifest (name, icons 192×192 and 512×512, standalone display mode, theme colour) so that it can be added to the home screen.

**PN-002.** The application shall register a service worker that receives push messages, shows the Reminder, and handles a tap on it (PN-210).

**PN-003.** All features of the application shall keep working when the browser does not support service workers or push, or when notifications are blocked. In that case only the reminder control from PN-101 changes (see PN-103).

**PN-004.** Push shall work only over HTTPS (provided by the hosting).

#### Turning reminders on and off

**PN-101.** The footer shall contain a reminder control with a bell icon. The control shall show whether reminders are on or off for the currently opened list, have a localized accessible name and tooltip, and be reachable by keyboard.

**PN-102.** When reminders are off, activating the control shall first show a short explanation (what is sent, at most once a day, counts only, how to turn it off, link to the privacy note from PN-405) and a button to confirm. The browser permission prompt shall appear only after the user confirms, never on page load.

**PN-103.** The control shall handle these states and tell the user what to do:

| State | Behaviour |
|---|---|
| Not supported | the control is disabled and explains that this browser cannot show reminders |
| Permission not asked | normal flow from PN-102 |
| Permission denied in the browser | explains that notifications are blocked and where to allow them; does not ask again by itself |
| Subscribed | shows "on"; activating it turns reminders off (PN-105) |

**PN-104.** On devices where the browser allows push only for an app added to the home screen (iPhone / iPad), the control shall show short instructions for adding LeafLOG to the home screen instead of the permission prompt.

**PN-105.** Turning reminders off at any time shall remove the subscription from the browser and from the server, and confirm it to the user. No further Reminders are sent to that device.

**PN-106.** A subscription belongs to one device (browser) and one list. The same user may enable reminders on several devices; each device is turned on and off separately. Enabling again on the same device shall not create a duplicate subscription.

**PN-107.** The control state shall always reflect the list that is currently open. Reminders enabled for one list do not turn on reminders for another list.

**PN-108.** All texts of the control, the explanation, the confirmations and the Reminder shall exist in Ukrainian and English.

**PN-109.** The application shall never ask for notification permission again on its own after the user declined it or turned reminders off.

#### Schedule and content of the Reminder

**PN-201.** The Reminder is sent by a scheduled job that runs once a day at a fixed time: 07:00 UTC, which is 09:00 in Kyiv in winter and 10:00 in summer.

**PN-202.** Time zones are not supported: every subscriber is served at the same moment. For the calculation in PN-203, "today" is the current date in the Europe/Kyiv time zone.

**PN-203.** At the moment of sending, the job shall read the current list data and determine due plants with the same rules as the application (FR-072 … FR-075, FR-087 … FR-089), including: fertilizing disabled means never due for fertilizing; a missing last watered / fertilized date means due.

**PN-204.** The Reminder is sent only if W > 0 or F > 0. If nothing is due, or the list is empty or no longer exists, nothing is sent.

**PN-205.** At most one Reminder per subscription per day. If the job runs twice on the same day (for example, a repeated cron call), the second run shall send nothing.

**PN-206.** The Reminder contains counts only, never plant names or any other plant data. Title: `LeafLOG`.

**PN-207.** The text of the Reminder depends on W and F:

| Case | English | Ukrainian |
|---|---|---|
| W > 0 and F > 0 | `{W} of your plants are thirsty, and {F} wouldn't say no to a snack too 💧` | `{W} ваших рослинок хочуть пити, а {F} не проти ще й підживитись 💧` |
| W > 0 and F = 0 | `{W} of your plants are thirsty 💧` | `{W} ваших рослинок хочуть пити 💧` |
| W = 0 and F > 0 | `{F} of your plants wouldn't mind a little snack today 🌱` | `{F} ваших рослинок не проти підживитись 🌱` |

Singular and plural forms shall be correct (see PN-208). The texts above are the default wording and may be refined without changing the rules.

**PN-208.** Grammar of the text shall match the number:

- English: `1 of your plants is thirsty` / `3 of your plants are thirsty`.
- Ukrainian (рослинка): the noun and the verb that follow the first number (W, or F in the fertilizer-only text) take the form of that number: `ваша рослинка хоче / не проти` for numbers ending in 1 (except 11), `ваші рослинки хочуть / не проти` for numbers ending in 2, 3, 4 (except 12, 13, 14), and `ваших рослинок хочуть / не проти` for all other numbers, including 11 … 14. The second number in the "both" text (`а {F} не проти ще й підживитись`) needs no agreement.

**PN-209.** The language of the Reminder is the UI language that was selected when reminders were turned on. Changing the UI language later does not change it; the user can turn reminders off and on to switch.

**PN-210.** Tapping the Reminder shall open LeafLOG (or focus an already open window) on the list the Reminder belongs to, showing current data.

**PN-211.** A new Reminder for the same list shall replace the previous one that is still in the notification tray, so reminders never pile up.

#### Not annoying (summary of the rules above)

**PN-301.** One Reminder per day at most (PN-205), only when something is due (PN-204), only at the fixed morning time (PN-201), counts only in one short message (PN-206, PN-207).

**PN-302.** A plant watered or fertilized before the sending time is not counted (PN-203 reads the data at the moment of sending).

**PN-303.** Reminders can be turned off in one action from the footer at any time (PN-101, PN-105) and the application shall not ask again (PN-109).

#### Data and privacy

**PN-401.** For each subscription the server stores only: the technical push address and keys of the browser (required to deliver), the list id, the language (PN-209), the creation date, the date of the last Reminder, and a hash of the turn-off token (PN-503). It shall not store email, name, phone number, IP address, device description or location.

**PN-402.** The Reminder text never contains plant names or personal data (PN-206).

**PN-403.** A subscription shall be deleted when the user turns reminders off, and when the push service reports that it is no longer valid (for example, HTTP 404 or 410).

**PN-404.** Subscription data is used only to send Reminders. It is not shared with anyone other than the push services of the browser vendor that are technically required for delivery, and is not used for analytics or advertising.

**PN-405.** The explanation from PN-102 shall link to a short privacy note (Ukrainian and English) stating what is stored, why, for how long, and how to delete it.

#### Security

**PN-501.** The subscribe endpoint shall validate: the list id format and that the list exists; the structure of the subscription; and that the push address is an HTTPS address of a known push service (allow-list). The server shall never send a request to an address outside the allow-list.

**PN-502.** Limits: maximum number of subscriptions per list; maximum size of a request body; rate limiting on subscribe and turn-off requests. Requests over a limit are rejected with a clear status and change nothing.

**PN-503.** Each subscription gets a random turn-off token that is returned to the device that created it (and stored there). Turning reminders off requires this token. Knowing only the list URL shall not allow reading, listing or removing other devices' subscriptions. (Joining a list by URL remains possible, KL-001.)

**PN-504.** The scheduled job endpoint shall accept only requests that carry the job secret. A request without it gets 401 and sends nothing.

**PN-505.** The private push key (VAPID) and the job secret exist only in environment variables, never in the repository or in client code.

**PN-506.** Error responses shall not reveal internal details (stack traces, database messages, key names).

**PN-507.** A failure while sending to one subscription shall not stop the others, and shall be handled according to PN-403.

**PN-508.** The number of subscriptions processed in one run shall have an upper limit so that the job finishes within the hosting time limit and within the free database quota; the limit is documented.

**PN-509.** *(Prerequisite.)* Before this feature is released, the input validation and limits from SEC-006 and the id strength from SEC-007 shall be implemented at least for the new endpoints, in a separate change that is merged first.

#### Non-functional

**PN-601.** The application, including the footer control, shall remain usable on mobile and desktop viewports and shall not shift the layout of the footer (FF requirements).

**PN-602.** The control shall be usable with a keyboard and a screen reader (visible focus, accessible name, state announced).

**PN-603.** The feature shall run within the free tiers of the hosting, the database and the push services.

### Acceptance Criteria

**AC-PN-01.** With reminders off, the footer shows the bell in the "off" state. Activating it shows the explanation and does not show the browser prompt until the user confirms.

**AC-PN-02.** After confirming and allowing notifications, the control shows "on" and a subscription exists for this device and list. Repeating the action does not create a second subscription.

**AC-PN-03.** If notifications are denied, the control explains how to allow them and the application does not ask again by itself.

**AC-PN-04.** Turning reminders off removes the subscription on the server and in the browser; the next daily run sends nothing to this device.

**AC-PN-05.** A list with W = 3 and F = 2 produces one Reminder with the "both" text; W = 3 and F = 0 the "water only" text; W = 0 and F = 2 the "fertilizer only" text; W = 0 and F = 0 no Reminder.

**AC-PN-06.** The numbers in the text are correct for the boundaries 0, 1, 2, 4, 5, 11, 12, 21 in both languages (grammar from PN-208).

**AC-PN-07.** A plant watered in the application before the sending time is not counted. A plant with fertilizing disabled is never counted in F.

**AC-PN-08.** The job run twice on the same day sends only one Reminder per subscription.

**AC-PN-09.** The Reminder language equals the UI language chosen when reminders were turned on, regardless of the language changed afterwards.

**AC-PN-10.** Tapping the Reminder opens the correct list with current data.

**AC-PN-11.** A request to the job endpoint without the secret returns 401 and sends nothing.

**AC-PN-12.** Subscribing with an address outside the allow-list, with an unknown list id, or with an oversized body is rejected and changes nothing. Exceeding the per-list limit is rejected.

**AC-PN-13.** Knowing only the list URL does not allow turning off another device's subscription.

**AC-PN-14.** When the push service reports an expired subscription (404/410), the server deletes it and continues with the others.

**AC-PN-15.** The Reminder contains no plant names and the stored subscription contains none of the data excluded in PN-401.

**AC-PN-16.** The application works as before when push is not supported or notifications are blocked.

### Known Limitations (planned)

**KL-PN-01.** No time zone support: all users get the Reminder at the same moment (PN-201, PN-202).

**KL-PN-02.** The scheduled job on the free hosting plan runs once a day and its exact minute is not guaranteed.

**KL-PN-03.** Delivery is not guaranteed: push services and operating systems may delay or drop notifications (battery saver, "Do not disturb", blocked notifications).

**KL-PN-04.** On iPhone / iPad push works only for the app added to the home screen.

**KL-PN-05.** The rules that decide which plants are due exist both in the browser and on the server, so a future change of FR-072 … FR-089 must be made in both places.

**KL-PN-06.** The language of the Reminder does not follow later changes of the UI language (PN-209).

**KL-PN-07.** Anyone who has the list URL can enable reminders for it on their own device (KL-001); they receive counts only.

### Open Questions (to verify during implementation)
1. **Home screen app and list id on iPhone.** An app added to the home screen may not share the browser's saved list id. Verify on a real iPhone how the installed app opens the correct list, and adjust PN-001 / PN-210 if needed.
2. **Exact cron minute** on the free plan (KL-PN-02) and whether it affects "morning".
3. **Database budget.** Number of database commands per daily run against the free quota (PN-508).
4. **Later options** that are out of scope now: snooze, auto-pause for ignored reminders, user-selected time, time zones, Telegram channel.
