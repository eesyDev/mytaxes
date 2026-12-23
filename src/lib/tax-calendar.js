// Налоговый календарь: сроки из норм, перенос с нерабочих дней (п. 2 ст. 64 НК), файл .ics.
// Даты — строки ГГГГ-ММ-ДД, чтобы часовой пояс не сдвигал день.

// Нерабочие праздничные дни 2027 по закону о праздниках (ст. 5) вместе с переносами с выходных.
// Курбан айт — 16 мая, воскресенье, дополнительного выходного не даёт. Приказ о переносах дней пока не учтён.
export const HOLIDAYS_2027 = ['01-01', '01-02', '01-04', '01-07', '03-08', '03-15', '03-21', '03-22', '03-23', '03-24',
  '05-01', '05-03', '05-07', '05-09', '05-10', '07-06', '10-25', '12-16'].map((d) => `2027-${d}`);

export const PROFILES = [
  { key: 'ip-simpl', label: 'ИП на упрощёнке' },
  { key: 'ip-our', label: 'ИП на ОУР' },
  { key: 'self', label: 'Самозанятый' },
  { key: 'too-simpl', label: 'ТОО на упрощёнке' },
  { key: 'too-our', label: 'ТОО на ОУР' },
  { key: 'person', label: 'Физлицо' },
];
// who — для кого вопрос имеет смысл.
export const OPTIONS = [
  { key: 'workers', label: 'Есть работники', who: ['ip-simpl', 'ip-our', 'too-simpl', 'too-our'] },
  { key: 'vat', label: 'Плательщик НДС', who: ['ip-our', 'too-our'] },
  { key: 'import', label: 'Ввожу товары из ЕАЭС', who: ['ip-simpl', 'ip-our', 'too-simpl', 'too-our'] },
  { key: 'advance', label: 'Плачу авансы по КПН', who: ['too-our'] },
  { key: 'property', label: 'Есть транспорт, земля или недвижимость в бизнесе', who: ['ip-our', 'too-simpl', 'too-our'] },
];

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const iso = (date) => date.toISOString().slice(0, 10);
const utc = (s) => new Date(`${s}T00:00:00Z`);
const addDays = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

export const isWorkday = (s) => ![0, 6].includes(utc(s).getUTCDay()) && !HOLIDAYS_2027.includes(s);
export function shiftToWorkday(s) {
  while (!isWorkday(s)) s = addDays(s, 1);
  return s;
}
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

function build() {
  const list = [];
  const add = (due, type, title, who, extra = {}) => {
    const date = shiftToWorkday(due);
    list.push({ id: `${due}-${list.length}`, due, date, type, title, who, ...extra });
  };
  const BUSINESS = ['ip-simpl', 'ip-our', 'too-simpl', 'too-our'];

  // Ежемесячные сроки: с 25 декабря 2026 по декабрь 2027.
  for (let i = -1; i < 12; i++) {
    const year = i < 0 ? 2026 : 2027;
    const month = (i + 12) % 12;
    const day = (d) => `${year}-${String(month + 1).padStart(2, '0')}-${d}`;
    const prev = (month + 11) % 12;
    const past = `за ${MONTHS[prev]} ${i < 1 ? 2026 : 2027}`;
    add(day(25), 'pay', `Платежи ИП за себя ${past}`, ['ip-simpl', 'ip-our'],
      { text: 'ОПВ, ОПВР, социальные отчисления и ВОСМС.', href: '/calculators/ip' });
    add(day(25), 'pay', `Социальные платежи 4% ${past}`, ['self'],
      { text: 'Если доход идёт через платформу, платежи перечисляет она.', href: '/calculators/samozanyatyy' });
    add(day(25), 'pay', `Налоги и взносы с зарплаты ${past}`, ['ip-simpl', 'too-simpl'],
      { needs: 'workers', text: 'ИПН, ОПВ, ОПВР, СО, ВОСМС и ООСМС или единый платёж. ИПН считают по месяцу выплаты.', href: '/calculators/salary-too-usn' });
    add(day(25), 'pay', `Налоги и взносы с зарплаты ${past}`, ['ip-our', 'too-our'],
      { needs: 'workers', text: 'ИПН, ОПВ, ОПВР, СО, ВОСМС, ООСМС и социальный налог. ИПН считают по месяцу выплаты.', href: '/calculators/salary-too-our' });
    add(day(25), 'pay', `Аванс по КПН за ${MONTHS[month]} ${year}`, ['too-our'], { needs: 'advance' });
    if (i >= 0) add(day(20), 'both', `Форма 328.00 и налоги по ввозу ${past}`, BUSINESS,
      { needs: 'import', text: 'Заявление о ввозе и НДС на импорт. Платят и те, кто не состоит на учёте по НДС.' });
  }

  // Квартальные.
  for (const [m, quarter] of [['02', 'IV квартал 2026'], ['05', 'I квартал 2027'], ['08', 'II квартал 2027'], ['11', 'III квартал 2027']]) {
    add(`2027-${m}-15`, 'report', `Форма 200.00 за ${quarter}`, BUSINESS, { needs: 'workers', text: 'Отчёт по ИПН и социальным платежам за работников.' });
    add(`2027-${m}-15`, 'report', `Форма 300.00 за ${quarter}`, ['ip-our', 'too-our'], { needs: 'vat', text: 'Декларация по НДС.', href: '/calculators/nds' });
    add(`2027-${m}-25`, 'pay', `НДС за ${quarter}`, ['ip-our', 'too-our'], { needs: 'vat' });
    add(`2027-${m}-25`, 'pay', 'Текущий платёж по налогу на имущество', ['ip-our', 'too-simpl', 'too-our'],
      { needs: 'property', text: 'Если вы сдаёте расчёт 701.01.' });
  }
  add('2027-02-15', 'report', 'Расчёт 701.01 по налогу на имущество на 2027 год', ['ip-our', 'too-simpl', 'too-our'],
    { needs: 'property', text: 'Нужен, если налог за год больше 300 МРП.' });

  // Упрощёнка.
  for (const [m, half] of [['02', '2-е полугодие 2026'], ['08', '1-е полугодие 2027']]) {
    add(`2027-${m}-15`, 'report', `Форма 910.00 за ${half}`, ['ip-simpl', 'too-simpl'], { text: 'Сдают даже при нулевом доходе.', href: '/calculators/forma-910' });
    add(`2027-${m}-25`, 'pay', `Налог по форме 910.00 за ${half}`, ['ip-simpl', 'too-simpl'], { text: 'Базовая ставка 4%, в районе может быть другая.', href: '/calculators/forma-910' });
  }

  // Годовые.
  add('2027-03-31', 'report', 'Форма 220.00 за 2026 год', ['ip-our'], { text: 'Годовая декларация ИП на общем режиме.' });
  add('2027-04-10', 'pay', 'ИПН по форме 220.00 за 2026 год', ['ip-our']);
  add('2027-03-31', 'report', 'Форма 100.00 за 2026 год', ['too-our'], { text: 'Годовая декларация по КПН.' });
  add('2027-04-10', 'pay', 'КПН по форме 100.00 за 2026 год', ['too-our']);
  add('2027-04-20', 'report', 'Расчёт авансов по КПН на апрель–декабрь', ['too-our'], { needs: 'advance', text: 'Форма 101.02.' });
  add('2027-03-31', 'report', 'Форма 700.00 за 2026 год', ['ip-our', 'too-simpl', 'too-our'],
    { needs: 'property', text: 'Налоги на транспорт, землю и имущество. ИП отчитываются только по земле и имуществу.' });
  add('2027-04-10', 'pay', 'Налоги по форме 700.00 за 2026 год', ['ip-our', 'too-simpl', 'too-our'], { needs: 'property' });

  // Физлица.
  add('2027-04-01', 'pay', 'Транспортный налог за 2026 год', ['person'], { text: 'Если у вас была машина.', href: '/calculators/transportnyy-nalog' });
  add('2027-09-15', 'report', 'Форма 270.00 за 2026 год', ['person'], { text: 'Сдают не все: нужны основания, например продажа имущества, крипта или счета за рубежом.', href: '/blog/270-forma' });
  add('2027-09-15', 'report', 'Форма 250.00', ['person'], { text: 'Только если обязанность возникла впервые.', href: '/blog/250-vs-270' });
  add('2027-09-25', 'pay', 'ИПН по форме 270.00 за 2026 год', ['person'], { href: '/blog/270-forma' });
  add('2027-10-01', 'pay', 'Налог на имущество и землю за 2026 год', ['person'], { text: 'Если у вас есть квартира, дом или участок.', href: '/blog/nalog-na-imushchestvo-fizlic-2027' });

  return list.sort((a, b) => a.date.localeCompare(b.date) || (a.type === 'pay') - (b.type === 'pay'));
}

export const DEADLINES = build();

export const filterDeadlines = (who, options = []) =>
  DEADLINES.filter((d) => d.who.includes(who) && (!d.needs || options.includes(d.needs)));

// ─── Файл календаря (RFC 5545): события на весь день, напоминание за три дня в 9:00 ───
const escapeIcs = (s) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
function fold(line) {
  // Строка не длиннее 75 байт, кириллическую букву пополам не режем.
  const enc = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) { out += '\r\n '; size = 1; }
    out += ch;
    size += n;
  }
  return out;
}
export function toIcs(items, now = new Date()) {
  const compact = (s) => s.replaceAll('-', '');
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MyTaxes.kz//Tax calendar//RU', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Налоговый календарь'];
  for (const d of items) {
    const action = d.type === 'report' ? 'Сдать' : d.type === 'pay' ? 'Заплатить' : 'Сдать и заплатить';
    lines.push('BEGIN:VEVENT', `UID:${d.id}@mytaxes.kz`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.date)}`, `DTEND;VALUE=DATE:${compact(addDays(d.date, 1))}`,
      `SUMMARY:${escapeIcs(`${action}: ${d.title}`)}`,
      `DESCRIPTION:${escapeIcs(`${d.text ? `${d.text} ` : ''}Проверьте срок на https://www.mytaxes.kz/nalogovyy-kalendar/`)}`,
      'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeIcs(d.title)}`, 'TRIGGER:-P2DT15H', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
