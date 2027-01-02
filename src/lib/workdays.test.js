// Проверка по таблицам рабочего времени и примеру Минтруда о компенсации.
import assert from 'node:assert/strict';
import { WORKDAYS } from '../data/tax-years.js';
import { monthNorm, isWorkday, nextWorkday, previousWorkday, countWorkdays } from './workdays.js';
import { averageDaily, vacationPeriod, earnedDays, calculateVacation } from './vacation.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `ожидалось ${b}, получено ${a}`);
const norms = (y) => Array.from({ length: 12 }, (_, i) => monthNorm(`${y}-${String(i + 1).padStart(2, '0')}`));
const sum = (a, k) => a.reduce((s, m) => s + m[k], 0);

const tests = {
  'Пятидневка совпадает с таблицей калькуляторов': () => {
    for (const y of [2026, 2027]) assert.deepEqual(norms(y).map((m) => m.five), WORKDAYS[y]);
  },
  'Шестидневка и часы 2027': () => {
    const n = norms(2027);
    assert.deepEqual(n.map((m) => m.six), [23, 24, 22, 26, 23, 26, 26, 26, 26, 25, 26, 26]);
    assert.equal(sum(n, 'h40'), 1976); near(sum(n, 'h36'), 1778.4);
    assert.equal(sum(n, 'six40'), 1993); assert.equal(sum(n, 'six36'), 1794);
  },
  'Шестидневка 2026: 299 дней, 1993 часа': () => { const n = norms(2026); assert.equal(sum(n, 'six'), 299); assert.equal(sum(n, 'six40'), 1993); },
  'Разница пятидневки и шестидневки': () => {
    assert.equal(isWorkday('2027-01-04'), false); assert.equal(isWorkday('2027-01-04', 6), true);
    assert.equal(isWorkday('2027-05-10', 6), false); assert.equal(nextWorkday('2027-03-19'), '2027-03-25');
    assert.equal(previousWorkday('2027-03-25'), '2027-03-19');
  },
  'Переносы с 3 на 5 июля и с 11 на 17 декабря — только для пятидневки': () => {
    for (const [sat, off] of [['2027-07-03', '2027-07-05'], ['2027-12-11', '2027-12-17']]) {
      assert.equal(isWorkday(sat), true); assert.equal(isWorkday(off), false);
      assert.equal(isWorkday(sat, 6), true); assert.equal(isWorkday(off, 6), true);
    }
    assert.equal(nextWorkday('2027-07-03'), '2027-07-07'); assert.equal(nextWorkday('2027-12-15'), '2027-12-20');
  },
  'Праздник продлевает отпуск, Рождество и перенос — нет': () => {
    assert.deepEqual(vacationPeriod('2027-07-01', 14), { work: 10, holidays: 1, last: '2027-07-15' });
    assert.equal(vacationPeriod('2027-01-05', 7).last, '2027-01-11');
    assert.deepEqual(vacationPeriod('2027-03-16', 14), { work: 10, holidays: 3, last: '2027-04-01' });
  },
  'Пример Минтруда: 10 рабочих дней по 14 634,15 ₸ — та же формула': () => {
    near(3600000 / 246 * 10, 146341.46);
    const { daily, days } = averageDaily({ salary: 300000, hired: '2020-01-01', event: '2027-01-15' });
    assert.equal(days, 247); near(daily, 3600000 / 247);
  },
  'Пример Минтруда: накоплено 23 дня': () => assert.equal(earnedDays('2025-02-24', '2026-02-06'), 23),
  'Меньше года, неполный первый месяц и первый месяц работы': () => {
    const part = averageDaily({ salary: 200000, hired: '2027-03-01', event: '2027-05-20' });
    assert.equal(part.days, 40); near(part.daily, 10000);
    const mid = averageDaily({ salary: 220000, hired: '2027-04-16', event: '2027-05-20' });
    assert.equal(mid.days, countWorkdays('2027-04-16', '2027-04-30')); near(mid.daily, 10000);
    near(averageDaily({ salary: 180000, hired: '2027-05-04', event: '2027-05-20' }).daily, 10000);
  },
  'Отпускные: суммы, выход, срок выплаты': () => {
    const r = calculateVacation({ salary: 300000, hired: '2020-01-01', date: '2027-06-07', days: 14 });
    assert.equal(r.work, 10); assert.equal(r.last, '2027-06-20'); assert.equal(r.back, '2027-06-21'); assert.equal(r.payBy, '2027-06-02');
    near(r.gross, r.daily * 10); near(r.net, r.gross - r.opv - r.vosms - r.ipn);
    near(r.ipn, Math.max(0, r.gross * 0.88 - 140790) * 0.1);
  },
  'Увольнение: дни со следующего рабочего дня, использованные вычтены': () => {
    const r = calculateVacation({ mode: 'fired', salary: 300000, hired: '2026-01-01', date: '2026-12-31', used: 10 });
    assert.equal(r.earned, 24); assert.equal(r.count, 14); assert.equal(r.start, '2027-01-05');
    assert.equal(r.last, '2027-01-18'); assert.equal(r.work, 9); assert.equal(r.payBy, '2027-01-08');
    assert.equal(calculateVacation({ mode: 'fired', salary: 1, hired: '2026-12-01', date: '2026-12-31', used: 9 }).gross, 0);
  },
  'Ошибки ввода': () => {
    for (const p of [{ date: '' }, { date: '2027-01-10', hired: '2027-02-01' }, { date: '2028-05-01' }, { date: '2027-12-01', days: 500 }]) assert.ok(calculateVacation({ salary: 1, hired: '2020-01-01', ...p }).error);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log(`✅ ${name}`); } catch (err) { failed++; console.error(`❌ ${name}\n${err.message}`); }
}
console.log(`\nИтого: ${Object.keys(tests).length - failed} пройдено, ${failed} не пройдено`);
if (failed) process.exit(1);
