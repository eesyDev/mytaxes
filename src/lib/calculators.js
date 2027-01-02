// Чистые функции новых калькуляторов. Не зависят от UI, покрыты calculators.test.js.
import { TAX_YEARS } from '../data/tax-years.js';
import { ENPF_THRESHOLDS } from '../data/enpf-thresholds.js';
import { calculateGrossFromNet } from './salary-calc.js';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const positive = (value) => (Number.isFinite(value) && value > 0 ? value : 0);
const progressive = (income, threshold) => income * 0.10 + Math.max(0, income - threshold) * 0.05;

// ─── ИП ───
// income и expenses — за весь период (months месяцев). Платежи за себя считаются с месячной базы.
export function calculateIp({ year, regime = 'simpl', months = 1, income = 0, expenses = 0, rate = 4,
  realBase = false, workers = 0, workerNet = 0 }) {
  const { MRP, MZP, RATES, LIMITS } = TAX_YEARS[year];
  income = positive(income);
  expenses = positive(expenses);
  const profit = Math.max(0, income - expenses);

  // База за себя не больше дохода для налогообложения: на ОУР это доход минус расходы (ст. 245, 249 СК).
  const monthly = (regime === 'our' ? profit : income) / months;
  const base = realBase ? Math.max(monthly, MZP) : MZP;
  const hasIncome = income > 0;
  const opv = hasIncome ? Math.min(base, LIMITS.opvMaxBase) * RATES.opv * months : 0;
  const opvr = hasIncome ? Math.min(base, LIMITS.opvrMaxBase) * RATES.opvr * months : 0;
  const so = hasIncome ? Math.min(base, LIMITS.soMaxBase) * RATES.so * months : 0;
  const vosms = 1.4 * MZP * 0.05 * months;

  // ОУР: 10%, свыше 230 000 МРП за год — 15% (подп. 4 ст. 363 НК).
  const tax = regime === 'our' ? progressive(profit, 230000 * MRP) : income * rate / 100;

  // Соцналог ИП — только на ОУР: 2 МРП за себя и 1 МРП за работника в месяц (п. 3 ст. 557 НК).
  const staff = Math.floor(positive(workers));
  const socialTax = regime === 'our' ? (2 + staff) * MRP * months : 0;

  let staffTaxes = 0;
  if (staff > 0 && workerNet > 0) {
    const worker = calculateGrossFromNet(workerNet, { year, employerMode: 'simplified', deductions: { ded30: true } });
    staffTaxes = (worker.employee.totalDeductions + worker.employer.employerCost) * staff * months;
  }
  const total = opv + opvr + so + vosms + tax + socialTax + staffTaxes;
  return { opv, opvr, so, vosms, tax, socialTax, staffTaxes, total };
}

// ─── Форма 910.00, строки по приказу Минфина № 695 (прил. 27), ст. 724 и 726 НК ───
// base — месячная база взносов за себя, одинаковая во все месяцы. Суммы взносов — за полугодие.
export function calculateForm910({ year, ip = true, income = 0, rate = 4, base = 0, months = 6, olderThan1975 = false, workerCosts = 0 }) {
  const { MRP, MZP, RATES, LIMITS } = TAX_YEARS[year];
  income = positive(income);
  const reduction = Math.min(income, positive(workerCosts));
  const taxable = income - reduction;
  const tax = Math.round(taxable * positive(rate) / 100);
  const n = ip ? clamp(Math.floor(positive(months)), 0, 6) : 0;
  const own = Math.max(positive(base), MZP);
  const soMonth = Math.min(own, LIMITS.soMaxBase);
  const opvMonth = Math.min(own, LIMITS.opvMaxBase);
  const so = soMonth * RATES.so * n;
  const opv = opvMonth * RATES.opv * n;
  const opvr = olderThan1975 ? 0 : opvMonth * RATES.opvr * n;
  const vosms = 1.4 * MZP * 0.05 * n;
  const limit = 600000 * MRP;
  return { income, reduction, taxable, tax, soBase: soMonth * n, so, opvBase: opvMonth * n, opv, opvr, vosms,
    perMonth: n ? (so + opv + opvr + vosms) / n : 0, reductionThreshold: 24000 * MRP, limit,
    overLimit: income > limit, badRate: !(rate >= 2 && rate <= 6) };
}

// ─── Самозанятый ───
// ОПВ, ОПВР, ОСМС по 1% дохода; СО 1% с базы до 7 МЗП (ст. 101-1 СК).
export function calculateSelfEmployed({ year, income }) {
  const { MRP, MZP } = TAX_YEARS[year];
  income = positive(income);
  const part = income * 0.01;
  const so = Math.min(income, 7 * MZP) * 0.01;
  const limit = 300 * MRP;
  return { opv: part, opvr: part, osms: part, so, total: part * 3 + so, limit, overLimit: income > limit };
}

// ─── Единый платёж ───
// Доли от ставки: ст. 822 НК, ст. 244, 249, 251 СК, ст. 27–28 Закона об ОСМС.
export const SINGLE_PAYMENT = {
  2026: { rate: 24.8, shares: { ipn: 7.3, opv: 40.3, opvr: 14.1, so: 18.1, oosms: 12.1, vosms: 8.1 } },
  2027: { rate: 25.8, shares: { ipn: 7.0, opv: 38.8, opvr: 17.4, so: 17.4, oosms: 11.6, vosms: 7.8 } },
};

export function calculateSinglePayment({ year, gross }) {
  const { LIMITS } = TAX_YEARS[year];
  const { rate, shares } = SINGLE_PAYMENT[year];
  gross = positive(gross);
  const caps = { opv: LIMITS.opvMaxBase, opvr: LIMITS.opvrMaxBase, so: LIMITS.soMaxBase,
    oosms: LIMITS.oosmsMaxBase, vosms: LIMITS.vosmsMaxBase };
  const parts = {};
  for (const [key, share] of Object.entries(shares)) {
    parts[key] = Math.min(gross, caps[key] ?? Infinity) * rate / 100 * share / 100;
  }
  const withheld = parts.ipn + parts.opv + parts.vosms;
  const employer = parts.opvr + parts.so + parts.oosms;
  return { parts, withheld, employer, total: withheld + employer, net: gross - withheld, cost: gross + employer };
}

// ─── НДС ───
export function calculateVat({ amount, rate, mode }) {
  amount = positive(amount);
  if (mode === 'extract') {
    const vat = amount * rate / (100 + rate);
    return { net: amount - vat, vat, gross: amount };
  }
  const vat = amount * rate / 100;
  return { net: amount, vat, gross: amount + vat };
}

// ─── Транспортный налог, ст. 565–566 НК ───
export const CAR_BANDS = [
  { from: 0, to: 1100, mrp: 1 },
  { from: 1100, to: 1500, mrp: 2 },
  { from: 1500, to: 2000, mrp: 3 },
  { from: 2000, to: 2500, mrp: 6 },
  { from: 2500, to: 3000, mrp: 9 },
  { from: 3000, to: 4000, mrp: 15 },
  { from: 4000, to: Infinity, mrp: 117 },
];
const VEHICLE_BANDS = {
  truck: [[1, 3], [1.5, 5], [5, 7], [Infinity, 9]],      // грузоподъёмность, т
  bus: [[12, 9], [25, 14], [Infinity, 20]],              // посадочные места
  moto: [[55, 1], [Infinity, 10]],                       // мощность, кВт
};

export function calculateVehicleTax({ year, type = 'car', value, made, months = 12 }) {
  const { MRP } = TAX_YEARS[year];
  value = positive(value);
  if (!value) return { rateMrp: 0, base: 0, extra: 0, coefficient: 1, full: 0, tax: 0 };
  let rateMrp;
  let extra = 0;
  let coefficient = 1;
  if (type === 'car') {
    const band = CAR_BANDS.find((b) => value > b.from && value <= b.to);
    rateMrp = band.mrp;
    if (band.from >= 1500) extra = (value - band.from) * 7;
    const age = made ? year - made : 0;
    if (age > 20) coefficient = 0.5;
    else if (age > 10) coefficient = 0.7;
  } else {
    rateMrp = VEHICLE_BANDS[type].find(([max]) => value <= max)[1];
  }
  const base = rateMrp * MRP;
  const full = (base + extra) * coefficient;
  return { rateMrp, base, extra, coefficient, full, tax: full * clamp(months, 0, 12) / 12 };
}

// ─── Пенсионные накопления ───
export function calculatePension({ age, savings }) {
  const row = ENPF_THRESHOLDS.find((t) => t.age === age);
  if (!row) return null;
  savings = positive(savings);
  return {
    y26: { threshold: row.y26, available: Math.max(0, savings - row.y26), missing: Math.max(0, row.y26 - savings) },
    y27: { threshold: row.y27, available: Math.max(0, savings - row.y27), missing: Math.max(0, row.y27 - savings) },
  };
}

// ─── Декретные, ст. 76–85 СК ───
// startYear/startMonth (0–11) — месяц начала отпуска; роды — через 2 календарных месяца.
// workedMonths — сколько последних месяцев перед отпуском шли отчисления.
export const CHILD_BENEFIT_MRP = [5.76, 6.81, 7.85, 8.90];
// В 2027 году детские пособия считают не по общему МРП, а по 4 325 ₸ (ст. 11 закона о бюджете). В 2026-м МРП один: тоже 4 325 ₸.
const BENEFIT_MRP = 4325;
const minWage = (year) => (year >= 2027 ? TAX_YEARS[2027].MZP : 85000);

// Доход, который ГФСС учтёт за один месяц.
function countedIncome(status, income, year) {
  const mzp = minWage(year);
  if (income <= 0) return 0;
  if (status === 'self') return Math.min(income, 7 * mzp) * 0.01 / 0.05;
  const base = status === 'worker' ? income * 0.9 : income;
  return clamp(base, mzp, 7 * mzp);
}

export function calculateMaternity({ status = 'worker', income, startYear, startMonth, workedMonths = 24, days = 126, child = 1 }) {
  income = positive(income);
  const start = startYear * 12 + startMonth;
  const birth = start + 2;
  const sum = (end, count) => {
    let total = 0;
    for (let m = end - count; m < end; m++) {
      if (m < start && m >= start - workedMonths) total += countedIncome(status, income, Math.floor(m / 12));
    }
    return total;
  };
  const average12 = sum(start, 12) / 12;
  const average24 = sum(birth, 24) / 24;
  const birthYear = clamp(Math.floor(birth / 12), 2026, 2027);

  const maternityGross = average12 * days / 30;
  // Не меньше бюджетного пособия с учётом удержания ОПВ и не больше 40% от 7 МЗП.
  const floor = CHILD_BENEFIT_MRP[clamp(child, 1, 4) - 1] * BENEFIT_MRP;
  const participant = average24 > 0;
  const careNet = participant
    ? Math.max(Math.min(average24 * 0.4, 0.4 * 7 * minWage(birthYear)) * 0.9, floor)
    : floor;
  return {
    average12,
    average24,
    maternityGross,
    maternityNet: maternityGross * 0.9,
    careNet,
    careIsMinimum: careNet === floor,
    birthBenefit: (child >= 4 ? 63 : 38) * BENEFIT_MRP,
  };
}

// ─── Потеря работы, ст. 117–118 СК в редакции с 01.01.2027 ───
// totalMonths — весь стаж отчислений; workedMonths — сколько из последних 24 месяцев шли отчисления.
export function calculateJobLoss({ status = 'worker', income, startYear = 2027, startMonth = 0, totalMonths, workedMonths = 24 }) {
  income = positive(income);
  const total = Math.floor(positive(totalMonths));
  const worked = Math.min(24, total, Math.floor(positive(workedMonths)));
  const start = startYear * 12 + startMonth;
  let sum = 0;
  for (let m = start - worked; m < start; m++) sum += countedIncome(status, income, Math.floor(m / 12));
  const average = sum / 24;
  const term = total < 6 ? 0 : total < 12 ? 1 : total < 24 ? 2 : 3;
  const coefficient = total < 6 ? 0 : total < 12 ? 0.7 : total < 24 ? 0.75 : total < 36 ? 0.85 : total < 48 ? 0.9
    : total < 60 ? 0.95 : Math.min(1.3, 1 + 0.02 * Math.floor((total - 60) / 12));
  const max = 0.45 * 7 * minWage(startYear);
  const calculated = average * 0.45 * coefficient;
  const gross = Math.min(calculated, max);
  return { average, term, coefficient, max, capped: calculated > max, gross, net: gross * 0.9, totalNet: gross * 0.9 * term };
}

// ─── Криптовалюта: прирост стоимости, ст. 363 НК ───
export function calculateCrypto({ year, buy, sell, otherIncome = 0 }) {
  const threshold = 8500 * TAX_YEARS[year].MRP;
  const profit = Math.max(0, positive(sell) - positive(buy));
  const other = positive(otherIncome);
  const tax = progressive(other + profit, threshold) - progressive(other, threshold);
  return { profit, tax, threshold };
}

// ─── Сколько продаж нужно, чтобы осталась нужная сумма ───
// ИП на упрощёнке в 2027 году: налог со всей цены, взносы за себя с 1 МЗП. fixed — постоянные расходы за месяц.
export function calculateSalesTarget({ price, cost = 0, fixed = 0, goal, rate = 4 }) {
  const { MZP, RATES } = TAX_YEARS[2027];
  const self = MZP * (RATES.opv + RATES.opvr + RATES.so + 0.07);
  const perSale = positive(price) * (1 - rate / 100) - positive(cost);
  if (!(perSale > 0)) return { self, perSale, count: 0, revenue: 0, tax: 0, possible: false };
  const count = Math.ceil((positive(goal) + positive(fixed) + self) / perSale - 1e-9);
  const revenue = count * price;
  return { self, perSale, count, revenue, tax: revenue * rate / 100, possible: true };
}

// ─── Себестоимость партии товара из-за границы ───
// Пошлина — со стоимости с доставкой, НДС 16% — со стоимости вместе с пошлиной, сбор 6 МРП за декларацию.
export function calculateLandedCost({ goods, delivery = 0, units, duty = 0, extra = 0 }) {
  const base = positive(goods) + positive(delivery);
  const dutySum = base * positive(duty) / 100;
  const vat = (base + dutySum) * 0.16;
  const fee = 6 * TAX_YEARS[2027].MRP;
  const total = base + dutySum + vat + fee + positive(extra);
  return { duty: dutySum, vat, fee, total, perUnit: units > 0 ? total / units : 0 };
}

// ─── Пункт выдачи заказов ───
// turnover — сколько товаров выдано за месяц в деньгах, fee — процент владельцу, налог 4% с вознаграждения.
export function calculatePickupPoint({ turnover, fee, fixed = 0 }) {
  const { MZP, RATES } = TAX_YEARS[2027];
  const self = MZP * (RATES.opv + RATES.opvr + RATES.so + 0.07);
  const share = positive(fee) / 100;
  const income = positive(turnover) * share;
  const tax = income * 0.04;
  return { income, tax, self, left: income - tax - self - positive(fixed), breakEven: share ? (positive(fixed) + self) / (share * 0.96) : 0 };
}

// ─── Точка с продажами каждый день (кофейня) ───
// Налог 4% с выручки, взносы ИП за себя. breakEven — продаж в день до нуля, payback — месяцев до возврата вложений.
export function calculateShop({ perDay, price, cost = 0, fixed = 0, invest = 0, days = 30 }) {
  const target = calculateSalesTarget({ price, cost, fixed, goal: 0 });
  const left = positive(perDay) * days * target.perSale - positive(fixed) - target.self;
  return {
    left,
    breakEven: target.possible ? Math.ceil(target.count / days) : 0,
    payback: left > 0 && positive(invest) ? Math.ceil(positive(invest) / left) : 0,
  };
}
