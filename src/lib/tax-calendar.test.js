// Ожидаемые даты сверены с нормами НК и статьями-календарями на январь–март 2027.
import assert from 'node:assert/strict';
import { DEADLINES, HOLIDAYS_2027, isWorkday, shiftToWorkday, daysBetween, filterDeadlines, toIcs, PROFILES, OPTIONS } from './tax-calendar.js';
import { WORKDAYS } from '../data/tax-years.js';

const ALL = OPTIONS.map((o) => o.key);
const dates = (who, part, options = ALL) => filterDeadlines(who, options).filter((d) => d.title.includes(part)).map((d) => d.date);

const tests = {
  'Рабочие дни по месяцам совпадают с таблицей калькуляторов': () => {
    const counts = Array(12).fill(0);
    for (let d = new Date('2027-01-01T00:00:00Z'); d.getUTCFullYear() === 2027; d.setUTCDate(d.getUTCDate() + 1)) {
      if (isWorkday(d.toISOString().slice(0, 10))) counts[d.getUTCMonth()]++;
    }
    assert.deepEqual(counts, WORKDAYS[2027]);
  },
  'Перенос: Наурыз, суббота, праздник, рабочий день': () => {
    for (const [from, to] of [['2027-03-20', '2027-03-25'], ['2027-04-10', '2027-04-12'], ['2027-10-25', '2027-10-26'], ['2027-05-15', '2027-05-17'], ['2027-02-15', '2027-02-15']]) assert.equal(shiftToWorkday(from), to);
  },
  'Форма 910 и налог по ней': () => {
    for (const who of ['ip-simpl', 'too-simpl']) {
      assert.deepEqual(dates(who, 'Форма 910'), ['2027-02-15', '2027-08-16']);
      assert.deepEqual(dates(who, 'Налог по форме 910'), ['2027-02-25', '2027-08-25']);
    }
    assert.deepEqual(dates('ip-our', '910'), []);
  },
  'Квартальные и годовые отчёты': () => {
    assert.deepEqual(dates('too-our', 'Форма 200'), ['2027-02-15', '2027-05-17', '2027-08-16', '2027-11-15']);
    assert.deepEqual(dates('too-our', 'НДС за'), ['2027-02-25', '2027-05-25', '2027-08-25', '2027-11-25']);
    assert.deepEqual(dates('too-our', 'КПН по форме'), ['2027-04-12']);
    assert.deepEqual(dates('ip-our', 'Форма 220'), ['2027-03-31']);
    assert.deepEqual(dates('person', 'ИПН'), ['2027-09-27']);
  },
  'Ежемесячные платежи: 13 дат, периоды на стыке лет': () => {
    const own = filterDeadlines('ip-simpl').filter((d) => d.title.startsWith('Платежи ИП'));
    assert.deepEqual(own.map((d) => d.date.slice(2)), ['26-12-25', '27-01-25', '27-02-25', '27-03-25', '27-04-26', '27-05-25', '27-06-25', '27-07-26', '27-08-25', '27-09-27', '27-10-26', '27-11-25', '27-12-27']);
    assert.match(own[0].title, /ноябрь 2026/); assert.match(own[1].title, /декабрь 2026/); assert.match(own[2].title, /январь 2027/);
  },
  'Фильтр: без отметок нет зарплатных сроков и НДС': () => {
    assert.equal(filterDeadlines('ip-our').some((d) => d.needs), false);
    assert.deepEqual(dates('ip-simpl', '300.00'), []);
    for (const d of DEADLINES) for (const w of d.who) {
      assert.ok(PROFILES.some((p) => p.key === w));
      if (d.needs) assert.ok(OPTIONS.find((o) => o.key === d.needs).who.includes(w), `${d.title}: ${w}`);
    }
  },
  'Дни до срока': () => assert.equal(daysBetween('2026-12-23', '2027-01-25'), 33),
  'Файл .ics: события, конец дня, длина строк, уникальные UID': () => {
    const items = filterDeadlines('too-our', ALL);
    const ics = toIcs(items, new Date('2026-12-23T10:00:00Z'));
    assert.equal(ics.match(/BEGIN:VEVENT/g).length, items.length);
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20270331\r\nDTEND;VALUE=DATE:20270401'));
    assert.ok(ics.includes('DTSTAMP:20261223T100000Z'));
    for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
    assert.equal(new Set(DEADLINES.map((d) => d.id)).size, DEADLINES.length);
    assert.ok(ics.replace(/\r\n /g, '').includes('ВОСМС\\, ООСМС'));
  },
  'Праздники не повторяются': () => assert.equal(new Set(HOLIDAYS_2027).size, HOLIDAYS_2027.length),
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log(`✅ ${name}`); } catch (err) { failed++; console.error(`❌ ${name}\n${err.message}`); }
}
console.log(`\nИтого: ${Object.keys(tests).length - failed} пройдено, ${failed} не пройдено`);
if (failed) process.exit(1);
