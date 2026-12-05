# Feature Requirements v3.2
> **Status:** Implemented in two changes: the server side (link codes, bot webhook, daily job) and the footer control with its dialog. The prerequisite security change (PN-410) is merged. Changes made during implementation are listed in "Implementation notes" at the end.

## Watering Reminders in Telegram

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

**PN-007.** Turning reminders off from the application shall delete the Link on the server and confirm it to the user. The bot sends one last short message: *"Reminders are off."* / *"Нагадування вимкнено."* No more Reminders are sent to that chat for that list.

**PN-008.** The bot understands only these commands in a private chat:

| Command | Behaviour |
|---|---|
| `/start <code>` | creates the Link (PN-005) |
| `/start` without a code, `/help`, any other text | replies with a short help in both languages: what the bot does and how to turn it on (open LeafLOG, tap the bell in the footer) |
| `/stop` | deletes all Links of this chat and replies *"Reminders are off."* / *"Нагадування вимкнено."* in the language of the removed Link |

**PN-009.** If Telegram reports that the bot was blocked by the user or that the chat no longer exists, the server shall delete the Links of that chat.

**PN-010.** A chat may be linked to several lists (up to the limit in PN-408). Linking the same chat and list again shall not create a duplicate Link.

**PN-011.** All texts of the control, the explanation and the confirmations in the application shall exist in Ukrainian and English. The control reflects the list that is currently open. Reminders enabled for one list do not turn on reminders for another list.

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

### Known Limitations (planned)

**KL-PN-01.** No time zone support: all users get the Reminder at the same moment (PN-101, PN-102).

**KL-PN-02.** The scheduled job on the free hosting plan runs once a day and its exact minute is not guaranteed.

**KL-PN-03.** Delivery depends on Telegram and is not guaranteed (outages, user's notification settings, muted chat).

**KL-PN-04.** The user needs a Telegram account. Telegram is a third party that delivers the message; only counts are sent.

**KL-PN-05.** The rules that decide which plants are due exist both in the browser and on the server, so a future change of FR-072 … FR-089 must be made in both places.

**KL-PN-06.** The language of the Reminder does not follow later changes of the UI language (PN-109).

**KL-PN-07.** The "on" state is remembered per browser (PN-006). Another browser or device shows "off" for a list that already has a Link, and turning it off there is possible only with `/stop` in Telegram.

**KL-PN-08.** Anyone who has the list URL can start reminders for it in their own Telegram (KL-001); they receive counts only.

### Open Questions (to verify during implementation)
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
