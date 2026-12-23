// Ввоз легковой машины для личного пользования из стран вне ЕАЭС.
import { TAX_YEARS } from '../data/tax-years.js';

const positive = (value) => Math.max(0, Number(value) || 0);
const pick = (table, value) => table.find(([limit]) => value <= limit);

// Решение Совета ЕЭК № 107, приложение 2, таблица 2.
// Не старше 3 лет: [стоимость до, €; доля стоимости; минимум € за см³]
export const NEW_CAR = [[8500, 0.54, 2.5], [16700, 0.48, 3.5], [42300, 0.48, 5.5], [84500, 0.48, 7.5], [169000, 0.48, 15], [Infinity, 0.48, 20]];
// Старше 3 и до 5 лет: [объём до, см³; € за см³]
export const USED_CAR = [[1000, 1.5], [1500, 1.7], [1800, 2.5], [2300, 2.7], [3000, 3], [Infinity, 3.6]];
// Утильсбор М1: 50 МРП × коэффициент по объёму, см³.
export const RECYCLING = [[1000, 1.5], [2000, 3.5], [3000, 5], [Infinity, 11.5]];
// Совокупный платёж за электромобиль по разъяснению КГД: пошлина 15% + НДС 16%.
export const ELECTRIC_RATE = 0.31;
export const CUSTOMS_FEE_MRP = 6;

// Платёж на таможне в евро для машины с двигателем внутреннего сгорания.
export function customsEur({ priceEur, cc, used }) {
  if (used) return pick(USED_CAR, cc)[1] * cc;
  const [, rate, min] = pick(NEW_CAR, priceEur);
  return Math.max(priceEur * rate, cc * min);
}

export const recyclingFee = (cc, mrp) => 50 * mrp * pick(RECYCLING, cc)[1];

// Ст. 615 НК, МРП. Возраст считают по году выпуска, включая сам этот год.
export function registrationMrp(yearsSinceMade, electric = false) {
  if (yearsSinceMade <= 1) return 0.25;
  if (yearsSinceMade === 2) return electric ? 25 : 50;
  return electric ? 250 : 500;
}

// Месяцы нумеруются с нуля. price — в валюте покупки, rate и eurRate — тенге за единицу валюты.
export function calculateCarImport({ year, month, madeYear, madeMonth, electric = false, cc, price, rate, eurRate }) {
  const months = (year - madeYear) * 12 + month - madeMonth;
  const priceKzt = positive(price) * positive(rate);
  cc = positive(cc);
  const missing = months < 0 || !priceKzt || !positive(eurRate) || (!electric && !cc);
  if (!Number.isFinite(months) || missing) return { status: 'incomplete' };
  // Ровно 36 и 60 месяцев: решает день, калькулятор считает по младшей группе.
  if (months > 60) return { status: 'too-old', months };
  const { MRP } = TAX_YEARS[year];
  const used = months > 36;
  const priceEur = priceKzt / eurRate;
  const customs = electric ? priceKzt * ELECTRIC_RATE : customsEur({ priceEur, cc, used }) * eurRate;
  const byVolume = !electric && (used || customs > priceKzt * pick(NEW_CAR, priceEur)[1] + 0.01);
  // У электромобиля сбор за оформление входит в совокупный платёж.
  const fee = electric ? 0 : CUSTOMS_FEE_MRP * MRP;
  const recycling = electric ? 0 : recyclingFee(cc, MRP);
  const registration = registrationMrp(year - madeYear, electric) * MRP;
  const total = customs + fee + recycling + registration;
  return { status: 'ok', months, used, boundary: months === 36 || months === 60, priceKzt, priceEur, customs, byVolume, fee, recycling, registration, total, share: total / priceKzt };
}
