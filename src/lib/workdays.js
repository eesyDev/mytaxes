// Рабочие и нерабочие дни. Даты — строки ГГГГ-ММ-ДД, чтобы часовой пояс не сдвигал день.
// Основание: ст. 3 и 5 закона о праздниках, ст. 84 ТК, производственный календарь Минтруда на 2027 год.
const list = (year, days) => days.split(' ').map((d) => `${year}-${d}`);

// Праздничные дни: в счёт отпуска не входят (ст. 90 ТК).
export const PUBLIC_HOLIDAYS = [
  ...list(2025, '12-16'),
  ...list(2026, '01-01 01-02 03-08 03-21 03-22 03-23 05-01 05-07 05-09 07-06 10-25 12-16'),
  ...list(2027, '01-01 01-02 03-08 03-15 03-21 03-22 03-23 05-01 05-07 05-09 07-06 10-25 12-16'),
  ...list(2028, '01-01 01-02'),
];
// Рождество и первый день Курбан айта — выходные, но не праздничные: день отпуска не прибавляют.
const RELIGIOUS = [...list(2026, '01-07 05-27'), ...list(2027, '01-07 05-16'), ...list(2028, '01-07')];
// Выходные вместо праздников, совпавших с выходными: отдельно для пятидневки и шестидневки.
const MOVED = {
  5: [...list(2026, '03-09 03-24 03-25 05-11 10-26'), ...list(2027, '01-04 03-24 05-03 05-10 07-05 12-17'), ...list(2028, '01-03 01-04')],
  6: [...list(2026, '03-09 03-24 10-26'), ...list(2027, '03-24 05-10'), ...list(2028, '01-03')],
};
// Рабочие субботы при пятидневке: выходной с 3 июля перенесён на 5 июля, с 11 декабря на 17 декабря.
const WORKING_SATURDAYS = list(2027, '07-03 12-11');
export const FIRST_DATE = '2025-12-01';
export const LAST_DATE = '2028-02-29';

const utc = (s) => new Date(`${s}T00:00:00Z`);
export const addDays = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekday = (s) => utc(s).getUTCDay();
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);
export const isHoliday = (s) => PUBLIC_HOLIDAYS.includes(s);
export const isDayOff = (s, week = 5) => isHoliday(s) || RELIGIOUS.includes(s) || MOVED[week].includes(s);
export const isWorkingSaturday = (s) => WORKING_SATURDAYS.includes(s);
export const isWorkday = (s, week = 5) => weekday(s) !== 0 && !(week === 5 && weekday(s) === 6 && !isWorkingSaturday(s)) && !isDayOff(s, week);
export const nextWorkday = (s, week = 5) => { do s = addDays(s, 1); while (!isWorkday(s, week)); return s; };
export const previousWorkday = (s, week = 5) => { do s = addDays(s, -1); while (!isWorkday(s, week)); return s; };
export function countWorkdays(from, to, week = 5) {
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (isWorkday(d, week)) n++;
  return n;
}
export const monthStart = (s, shift = 0) => {
  const d = utc(`${s.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + shift);
  return d.toISOString().slice(0, 10);
};
export const monthEnd = (s) => addDays(monthStart(s, 1), -1);

// Норма месяца: 40 часов — это 8 ч при пятидневке, 7 ч и 5 ч в субботу при шестидневке; 36 часов — 7,2 ч и 6 ч.
export function monthNorm(month) {
  const from = `${month}-01`;
  const to = monthEnd(from);
  let saturdays = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (weekday(d) === 6 && isWorkday(d, 6)) saturdays++;
  const five = countWorkdays(from, to, 5);
  const six = countWorkdays(from, to, 6);
  return { days: daysBetween(from, to) + 1, five, six, h40: five * 8, h36: Math.round(five * 72) / 10,
    six40: six * 7 - saturdays * 2, six36: six * 6 };
}
