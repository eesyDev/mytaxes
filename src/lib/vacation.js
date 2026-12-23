// Отпускные и компенсация за неиспользованный отпуск: ст. 88, 90, 96, 114 ТК и Единые правила № 908.
import { addDays, countWorkdays, daysBetween, isHoliday, isWorkday, monthEnd, monthStart, nextWorkday, previousWorkday, FIRST_DATE, LAST_DATE } from './workdays.js';
import { calculateSalary } from './salary-calc.js';

const positive = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
const EVENT_MIN = '2026-12-17';
const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s ?? '') && !Number.isNaN(Date.parse(s));

// Средний дневной заработок за 12 месяцев до месяца события (п. 2, 8, 9 Правил).
// Оклад одинаковый: при повышении старые месяцы всё равно пересчитывают на новый оклад (п. 13).
export function averageDaily({ salary, hired, event, week = 5 }) {
  salary = positive(salary);
  let sum = 0;
  let days = 0;
  for (let i = -12; i < 0; i++) {
    const from = monthStart(event, i);
    const to = monthEnd(from);
    if (hired > to || from < FIRST_DATE) continue;
    const worked = countWorkdays(hired > from ? hired : from, to, week);
    sum += salary * worked / countWorkdays(from, to, week);
    days += worked;
  }
  // Первый месяц работы: оклад делят на рабочие дни текущего месяца (п. 12).
  if (!days) return { daily: salary / countWorkdays(monthStart(event), monthEnd(event), week), days: 0 };
  return { daily: sum / days, days };
}

// Отпуск считают в календарных днях, праздники не входят (ст. 90 ТК).
export function vacationPeriod(start, days, week = 5) {
  let left = Math.floor(positive(days));
  let work = 0;
  let holidays = 0;
  let last = start;
  for (let d = start; left > 0; d = addDays(d, 1)) {
    if (d > LAST_DATE) return null;
    if (isHoliday(d)) { holidays++; continue; }
    left--;
    last = d;
    if (isWorkday(d, week)) work++;
  }
  return { work, holidays, last };
}

// Накопленные дни: дни в год × дни работы ÷ 365, как в разъяснении Минтруда.
export function earnedDays(hired, fired, annual = 24) {
  return Math.round(positive(annual) * (daysBetween(hired, fired) + 1) / 365);
}

export function calculateVacation({ mode = 'vacation', salary, hired, date, days = 14, annual = 24, used = 0, week = 5, deduction = true }) {
  if (!isDate(date) || !isDate(hired)) return { error: 'Укажите обе даты.' };
  if (hired > date) return { error: 'Дата начала работы позже второй даты.' };
  if (date < EVENT_MIN || date > '2027-12-31') return { error: 'Калькулятор считает даты с 17 декабря 2026 по 31 декабря 2027 года.' };
  const fired = mode === 'fired';
  const earned = fired ? earnedDays(hired, date, annual) : null;
  const count = fired ? Math.max(0, earned - Math.floor(positive(used))) : Math.floor(positive(days));
  const start = fired ? nextWorkday(date, week) : date;
  const period = vacationPeriod(start, count, week);
  if (!period) return { error: 'Слишком много дней: календарь известен только до конца февраля 2028 года.' };
  const average = averageDaily({ salary, hired, event: date, week });
  const gross = average.daily * period.work;
  const year = Number(date.slice(0, 4));
  const tax = calculateSalary({ incomeItems: [{ type: 'salary', amount: gross }],
    options: { year, employerMode: 'simplified', partialMonth: true, deductions: { ded30: deduction } } });
  let payBy = date;
  for (let i = 0; i < 3; i++) payBy = fired ? nextWorkday(payBy, week) : previousWorkday(payBy, week);
  return { ...period, count, earned, start, daily: average.daily, periodDays: average.days, gross,
    opv: tax.employee.opv, vosms: tax.employee.vosms, ipn: tax.employee.ipn, net: tax.naRuki,
    back: nextWorkday(period.last, week), payBy, year };
}
