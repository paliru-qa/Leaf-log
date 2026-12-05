// Pure logic of the Telegram reminder (Feature 9): due plants, message texts.
// The due rules repeat the ones in index.html (waterStatus / fertStatus, FR-072 ... FR-075, FR-087 ... FR-089).
// If those rules change, change them here too (KL-PN-05).

// Current date in Kyiv as YYYY-MM-DD (PN-102).
export function kyivDate(now = new Date()) {
  for (const zone of ['Europe/Kyiv', 'Europe/Kiev']) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    } catch (e) { /* try the older zone name */ }
  }
  return now.toISOString().slice(0, 10);
}

function daysBetween(dateISO, todayISO) {
  if (!dateISO) return 9999;
  const a = Date.parse(dateISO + 'T00:00:00Z');
  const b = Date.parse(todayISO + 'T00:00:00Z');
  if (Number.isNaN(a)) return 9999;
  return Math.round((b - a) / 86400000);
}

// Returns { W, F }: plants that need water / fertilizer on the given day.
export function countDue(plants, todayISO) {
  let W = 0, F = 0;
  for (const p of Array.isArray(plants) ? plants : []) {
    if (!p || typeof p !== 'object') continue;
    const waterFreq = p.waterFreq || 7;
    if (!(daysBetween(p.lastWatered, todayISO) < waterFreq)) W++;
    if (p.fertEnabled) {
      const fertFreq = p.fertFreq || 30;
      if (!(daysBetween(p.lastFertilized, todayISO) < fertFreq)) F++;
    }
  }
  return { W, F };
}

// Ukrainian number agreement (PN-108): 'one' (1, 21 ...), 'few' (2-4, 22-24 ...), 'many' (the rest, 11-14).
export function ukForm(n) {
  const m100 = n % 100, m10 = n % 10;
  if (m100 >= 11 && m100 <= 14) return 'many';
  if (m10 === 1) return 'one';
  if (m10 >= 2 && m10 <= 4) return 'few';
  return 'many';
}

const UK_NOUN = { one: 'ваша рослинка', few: 'ваші рослинки', many: 'ваших рослинок' };
const UK_THIRSTY = { one: 'хоче пити', few: 'хочуть пити', many: 'хочуть пити' };

// Text of the reminder (PN-107, PN-108). Returns null when nothing is due (PN-104).
export function reminderText(W, F, lang) {
  if (!(W > 0) && !(F > 0)) return null;
  if (lang === 'uk') {
    if (W > 0) {
      const f = ukForm(W);
      const head = `${W} ${UK_NOUN[f]} ${UK_THIRSTY[f]}`;
      return F > 0 ? `${head}, а ${F} не проти ще й підживитись` : head;
    }
    return `${F} ${UK_NOUN[ukForm(F)]} не проти підживитись`;
  }
  if (W > 0) {
    const head = `${W} of your plants ${W === 1 ? 'is' : 'are'} thirsty`;
    return F > 0 ? `${head}, and ${F} wouldn't say no to a snack too` : head;
  }
  return `${F} of your plants wouldn't mind a snack today`;
}

export const BOT_TEXT = {
  en: {
    done: "Done! I'll send one short reminder a day, only when your plants need care. Send /stop to turn it off.",
    expired: 'This link has expired. Open LeafLOG and turn on reminders again.',
    off: 'Reminders are off.',
    limit: 'Too many reminders are linked already. Send /stop to remove some, then try again.',
    button: 'Open LeafLOG',
  },
  uk: {
    done: 'Готово! Надсилатиму одне коротке нагадування на день, лише коли рослинам потрібен догляд. Щоб вимкнути, надішліть /stop.',
    expired: 'Це посилання застаріло. Відкрийте LeafLOG і ввімкніть нагадування ще раз.',
    off: 'Нагадування вимкнено.',
    limit: 'Забагато підключених нагадувань. Надішліть /stop, щоб прибрати частину, і спробуйте ще раз.',
    button: 'Відкрити LeafLOG',
  },
};

export const HELP_TEXT =
  'LeafLOG sends one short reminder a day when your plants need care. To turn it on, open LeafLOG and tap the bell in the footer. Send /stop to turn it off.\n\n' +
  'LeafLOG надсилає одне коротке нагадування на день, коли рослинам потрібен догляд. Щоб увімкнути, відкрийте LeafLOG і натисніть дзвіночок у футері. Надішліть /stop, щоб вимкнути.';
