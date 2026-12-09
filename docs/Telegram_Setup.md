# Telegram reminder: one-time setup

For Feature 9 (see [Feature Requirements](Feature_Requirements.md#feature-9-daily-watering-reminder-in-a-telegram-bot)). Done once by the project owner, in Vercel and Telegram. Secrets are never put in the repository (PN-404).

## 1. Environment variables (Vercel, Project Settings, Environment Variables)

| Name | Value |
|---|---|
| `TELEGRAM_BOT_TOKEN` | token from @BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | a long random string you make up (letters, digits, `_`, `-`, at least 32 characters) |
| `CRON_SECRET` | another long random string; Vercel Cron sends it as `Authorization: Bearer ...` |
| `TELEGRAM_BOT_USERNAME` | optional, default `leaflog_reminder_bot` |
| `APP_URL` | optional, default `https://leaf-log-six.vercel.app` |

After adding or changing variables, redeploy.

## 2. Register the webhook (once, after the deploy)

Replace the values in angle brackets. Run it on your own computer, so the token stays out of the chat and out of the repository.

```
curl -sS "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  --data-urlencode "url=https://leaf-log-six.vercel.app/api/telegram-webhook" \
  --data-urlencode "secret_token=<TELEGRAM_WEBHOOK_SECRET>" \
  --data-urlencode 'allowed_updates=["message"]'
```

Expected answer: `{"ok":true,"result":true,"description":"Webhook was set"}`.

## 3. Daily job

`vercel.json` already contains the cron: `/api/cron-reminders` at `0 7 * * *` (07:00 UTC, 09:00 Kyiv in winter, 10:00 in summer). In Vercel, Settings, Cron Jobs shows it. The route answers 401 without `CRON_SECRET`.

## Limits that are set in code

| Limit | Value |
|---|---|
| Link code lifetime | 10 minutes, single use |
| Links per list / lists per chat | 5 / 3 |
| Links handled in one daily run | 200 |
| Code requests per list / per client | 10 per hour / 20 per hour |
| Bot messages per chat | 30 per 10 minutes |
