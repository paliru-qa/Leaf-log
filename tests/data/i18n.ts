/**
 * Application UI strings used in assertions by more than one spec, in both UI languages.
 * Keys follow the app's own I18N keys in index.html. Server and Telegram bot texts are not here:
 * they stay as constants in the API tests.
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
    reminderOff: 'Нагадування в Telegram',
    reminderOn: 'Нагадування увімкнено',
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
    reminderOff: 'Telegram reminders',
    nameLangHint: 'This change applies to the English version only',
    noInstructions: 'No instructions yet — add them while editing.',
  },
} as const;
