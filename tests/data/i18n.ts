/**
 * Application UI strings used in assertions, in both UI languages.
 * Keys and values follow the app's own I18N table in index.html; templates keep the app's
 * `{name}` placeholders and are filled with `format()`. Plant names and other test data are not here.
 * Server and Telegram bot texts stay as constants in the API tests.
 */
export const ui = {
  uk: {
    statusWaterOk: 'Полито',
    statusWaterToday: 'Полити',
    statusFertOk: 'Удобрено',
    statusFertDue: 'Удобрити',
    statusFertOff: 'Не удобрювати',
    waterAction: 'Полито',
    modeBulk: 'Відмітити кілька',
    langAria: 'Змінити мову',
    formTitleAdd: 'Додати рослину',
    formTitleEdit: 'Редагувати рослину',
    cardFertOff: 'Добриво не потрібне',
    detailFertOffNow: 'Зараз не потрібне',
    filterEmptyText: 'Немає рослин із таким статусом.',
    askAi: '✨ Запитати ШІ',
    bulkSelectedCount: '{n} обрано',
    bulkWillApply: ' · застосується: ',
    bulkNothingSelected: 'нічого не вибрано',
    bulkWater: 'полив',
    bulkWaterAndFert: 'полив і добриво',
    undoUpdated: 'Оновлено {what} для {count} {noun}.',
    plantsFew: 'рослини',
    plantsMany: 'рослин',
    reminderOff: 'Нагадування в Telegram',
    reminderOn: 'Нагадування увімкнено',
    reminderOnTitle: 'Нагадування увімкнено',
    reminderIntro: 'Бот у Telegram надсилатиме одне коротке повідомлення вранці, коли рослинам із цього списку час пити або підживитись.',
    reminderPoint2: 'У повідомленні лише кількість рослин, без назв.',
    reminderContinue: 'Продовжити',
    reminderCancel: 'Скасувати',
    reminderOpenTelegram: 'Відкрити Telegram',
    reminderDoneText: 'Нагадування увімкнено для цього списку.',
    reminderTurnOff: 'Вимкнути нагадування',
    reminderOffDone: 'Нагадування вимкнено.',
    reminderExpired: 'Посилання застаріло.',
    reminderTryAgain: 'Спробувати ще раз',
    reminderErrGeneric: 'Не вдалося. Спробуйте ще раз пізніше.',
    nameLangHint: 'Зміна застосується лише до української версії',
  },
  en: {
    statusWaterOk: 'Watered',
    statusWaterToday: 'Water',
    statusFertOk: 'Fertilized',
    statusFertDue: 'Needs fertilizer',
    statusFertOff: "Don't fertilize",
    waterAction: 'Watered',
    fertAction: 'Fertilized',
    editAction: 'Edit',
    modeBulk: 'Select multiple',
    langAria: 'Change language',
    bulkSelectedCount: '{n} selected',
    bulkWillApply: ' · will apply: ',
    bulkNothingSelected: 'nothing selected',
    reminderOff: 'Telegram reminders',
    nameLangHint: 'This change applies to the English version only',
    noInstructions: 'No instructions yet — add them while editing.',
  },
} as const;

/** Fills `{name}` placeholders the way the app does, e.g. format(ui.uk.bulkSelectedCount, { n: 1 }). */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));
}
