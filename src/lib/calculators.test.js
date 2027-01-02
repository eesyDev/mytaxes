// Ожидаемые значения посчитаны вручную по нормам или взяты из статей блога.
import assert from 'node:assert/strict';
import { calculateSalesTarget, calculateLandedCost, calculatePickupPoint, calculateShop, calculateIp, calculateSelfEmployed, calculateSinglePayment, calculateVat, calculateVehicleTax,
  calculatePension, calculateMaternity, calculateCrypto, SINGLE_PAYMENT, calculateJobLoss, calculateForm910 } from './calculators.js';
import { calculateSalary } from './salary-calc.js';
import { salaryExample, PLANNING_2027 } from '../data/planning-2027.js';
import { WORKDAYS } from '../data/tax-years.js';

const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${message ?? ''} ожидалось ${expected}, получено ${actual}`);

const tests = {
  'Зарплата 2027 совпадает с моделью статей': () => {
    for (const gross of [150000, 300000, 500000, 1000000]) {
      const r = calculateSalary({ incomeItems: [{ type: 'salary', amount: gross }],
        options: { year: 2027, employerMode: 'our', deductions: { ded30: true } } });
      const e = salaryExample(gross, PLANNING_2027);
      near(r.naRuki, e.net); near(r.totalCost, e.our); near(r.employer.so, e.so);
    }
  },
  'ИП: минимум за себя 2027 — 29 150 ₸': () => {
    const r = calculateIp({ year: 2027, income: 400000 });
    near(r.total - r.tax, 29150); near(r.tax, 16000);
  },
  'ИП: полгода равно шести одинаковым месяцам': () => {
    for (const regime of ['simpl', 'our']) for (const realBase of [false, true]) {
      const common = { year: 2027, regime, realBase, workers: 2, workerNet: 200000 };
      const month = calculateIp({ ...common, income: 900000, expenses: 300000 });
      const half = calculateIp({ ...common, months: 6, income: 5400000, expenses: 1800000 });
      near(half.total, month.total * 6, regime);
    }
  },
  'ИП: работник добавляет платежи, на ОУР ещё соцналог': () => {
    const r = calculateIp({ year: 2026, regime: 'our', income: 1000000, workers: 1, workerNet: 250575 });
    near(r.staffTaxes, 300000 - 250575 + 33000); near(r.socialTax, 3 * 4325);
  },
  'ИП: ставка маслихата': () => near(calculateIp({ year: 2026, income: 1000000, rate: 2 }).tax, 20000),
  'Самозанятый: предел СО и лимит': () => {
    near(calculateSelfEmployed({ year: 2027, income: 400000 }).total, 16000);
    near(calculateSelfEmployed({ year: 2027, income: 1407900 }).total, 49937);
    assert.equal(calculateSelfEmployed({ year: 2027, income: 1407900 }).overLimit, false);
    assert.equal(calculateSelfEmployed({ year: 2027, income: 1407901 }).overLimit, true);
  },
  'Единый платёж: доли дают 100%, пример статьи': () => {
    for (const y of [2026, 2027]) near(Object.values(SINGLE_PAYMENT[y].shares).reduce((a, b) => a + b), 100);
    near(calculateSinglePayment({ year: 2026, gross: 300000 }).total, 74400);
    const r = calculateSinglePayment({ year: 2027, gross: 300000 });
    near(r.total, 77400); near(r.parts.ipn, 5418); near(r.net + r.withheld, 300000);
  },
  'НДС: начислить и выделить': () => {
    near(calculateVat({ amount: 100000, rate: 16, mode: 'add' }).gross, 116000);
    near(calculateVat({ amount: 116000, rate: 16, mode: 'extract' }).vat, 16000);
  },
  'Транспорт: пример статьи, возраст, месяцы, границы': () => {
    near(calculateVehicleTax({ year: 2026, value: 1998 }).tax, 16461);
    near(calculateVehicleTax({ year: 2026, value: 1998, made: 2015 }).tax, 16461 * 0.7);
    near(calculateVehicleTax({ year: 2026, value: 1998, made: 2016 }).tax, 16461);
    near(calculateVehicleTax({ year: 2026, value: 1998, made: 2006 }).tax, 16461 * 0.7);
    near(calculateVehicleTax({ year: 2026, value: 1998, made: 2005 }).tax, 16461 * 0.5);
    near(calculateVehicleTax({ year: 2026, value: 1500 }).tax, 8650);
    near(calculateVehicleTax({ year: 2026, value: 1500, months: 4 }).tax, 8650 / 3);
    near(calculateVehicleTax({ year: 2027, value: 4500 }).tax, 117 * 4693 + 3500);
    near(calculateVehicleTax({ year: 2026, type: 'truck', value: 1.5 }).tax, 5 * 4325);
    near(calculateVehicleTax({ year: 2026, type: 'moto', value: 56 }).tax, 10 * 4325);
    near(calculateVehicleTax({ year: 2026, value: 0 }).tax, 0);
  },
  'Пенсионные: пример статьи': () => {
    const r = calculatePension({ age: 40, savings: 20000000 });
    near(r.y26.available, 6630000); near(r.y27.available, 1690000);
    assert.equal(calculatePension({ age: 63, savings: 1 }), null);
  },
  'Декретные: примеры статьи': () => {
    const jan = { startYear: 2027, startMonth: 0 };
    near(calculateMaternity({ ...jan, income: 300000 }).maternityNet, 1020600);
    near(calculateMaternity({ ...jan, income: 1000000 }).maternityNet, 2249100);
    near(calculateMaternity({ startYear: 2027, startMonth: 6, income: 1000000 }).maternityNet, 2579850);
    near(calculateMaternity({ startYear: 2028, startMonth: 0, income: 1000000 }).maternityNet, 2910600);
    near(calculateMaternity({ ...jan, status: 'self', income: 500000 }).maternityNet, 378000);
    near(calculateMaternity({ ...jan, status: 'ip', income: 85000 }).maternityNet, 321300);
    near(calculateMaternity({ ...jan, income: 300000, workedMonths: 6 }).maternityNet, 510300);
  },
  'Уход до 1,5 лет: два пустых месяца, минимум и предел': () => {
    near(calculateMaternity({ startYear: 2026, startMonth: 10, income: 500000 }).careNet, 148500);
    const low = calculateMaternity({ startYear: 2027, startMonth: 0, status: 'self', income: 100000 });
    near(low.careNet, 5.76 * 4325); assert.equal(low.careIsMinimum, true);
    near(calculateMaternity({ startYear: 2027, startMonth: 0, income: 0, child: 2 }).careNet, 6.81 * 4325);
  },
  'Потеря работы: примеры статьи, стаж, потолок, перерывы': () => {
    near(calculateJobLoss({ income: 400000, totalMonths: 60 }).net, 145800);
    near(calculateJobLoss({ income: 400000, totalMonths: 60 }).totalNet, 437400);
    near(calculateJobLoss({ income: 1000000, totalMonths: 60 }).net, 240975);
    const top = calculateJobLoss({ income: 1000000, totalMonths: 400 });
    near(top.gross, 346500); near(top.coefficient, 1.3); assert.equal(top.capped, true);
    for (const [months, term, k] of [[5, 0, 0], [6, 1, 0.7], [11, 1, 0.7], [12, 2, 0.75], [24, 3, 0.85], [36, 3, 0.9], [48, 3, 0.95], [59, 3, 0.95], [71, 3, 1], [72, 3, 1.02]]) {
      const r = calculateJobLoss({ income: 300000, totalMonths: months });
      assert.equal(r.term, term); near(r.coefficient, k);
    }
    near(calculateJobLoss({ income: 400000, totalMonths: 60, workedMonths: 12 }).net, 72900);
    near(calculateJobLoss({ income: 1000000, totalMonths: 60, startMonth: 6 }).average, (18 * 595000 + 6 * 770000) / 24);
    near(calculateJobLoss({ status: 'self', income: 500000, totalMonths: 60 }).average, 100000);
  },
  'Форма 910: строки, взносы, пределы': () => {
    const r = calculateForm910({ year: 2026, income: 12000000, base: 85000 });
    near(r.tax, 480000); near(r.perMonth, 21675); near(r.opvBase, 510000); near(r.vosms, 35700);
    near(calculateForm910({ year: 2027, income: 1 }).perMonth, 29150);
    near(calculateForm910({ year: 2026, income: 12000000, olderThan1975: true }).perMonth, 21675 - 2975);
    const big = calculateForm910({ year: 2026, income: 150000000, base: 1000000, months: 3, workerCosts: 300000 });
    near(big.taxable, 149700000); near(big.soBase, 595000 * 3); near(big.opvBase, 3000000); near(big.reductionThreshold, 103800000);
    const too = calculateForm910({ year: 2026, ip: false, income: 1000000, rate: 3 });
    near(too.tax, 30000); near(too.so + too.opv + too.opvr + too.vosms + too.perMonth, 0);
    near(calculateForm910({ year: 2026, income: 100, workerCosts: 500 }).tax, 0);
    assert.equal(calculateForm910({ year: 2026, income: 2595000001 }).overLimit, true);
    assert.equal(calculateForm910({ year: 2026, income: 1, rate: 7 }).badRate, true);
  },
  'Крипта: 10% и 15% сверх 8 500 МРП вместе с другими доходами': () => {
    near(calculateCrypto({ year: 2026, buy: 500000, sell: 800000 }).tax, 30000);
    near(calculateCrypto({ year: 2026, buy: 800000, sell: 500000 }).tax, 0);
    near(calculateCrypto({ year: 2026, buy: 0, sell: 1000000, otherIncome: 8500 * 4325 }).tax, 150000);
  },
  'Пособие на рождение в 2027 году считают по МРП 4 325 ₸': () => {
    near(calculateMaternity({ startYear: 2027, startMonth: 0, income: 0 }).birthBenefit, 38 * 4325);
    near(calculateMaternity({ startYear: 2027, startMonth: 0, income: 0, child: 4 }).birthBenefit, 63 * 4325);
  },
  'Сколько продать, чтобы остался миллион': () => {
    const r = calculateSalesTarget({ price: 10000, cost: 1500, goal: 1000000 });
    near(r.self, 29150); near(r.perSale, 8100); assert.equal(r.count, 128);
    assert.equal(calculateSalesTarget({ price: 12000, cost: 9700, goal: 1000000 }).count, 566);
    assert.ok(r.count * r.perSale - r.self >= 1000000 && (r.count - 1) * r.perSale - r.self < 1000000);
    assert.equal(calculateSalesTarget({ price: 1000, cost: 970, goal: 1000000 }).possible, false);
  },
  'Себестоимость партии из Китая': () => {
    const r = calculateLandedCost({ goods: 450000, delivery: 75000, units: 300, duty: 10, extra: 250000 });
    near(r.duty, 52500); near(r.vat, 92400); near(r.fee, 28158); near(r.total, 948058); near(r.perUnit, 948058 / 300);
    near(calculateLandedCost({ goods: 100, units: 0 }).perUnit, 0);
  },
  'Пункт выдачи: доход и точка безубыточности': () => {
    const r = calculatePickupPoint({ turnover: 20000000, fee: 5, fixed: 600000 });
    near(r.income, 1000000); near(r.tax, 40000); near(r.left, 330850);
    near(calculatePickupPoint({ turnover: r.breakEven, fee: 5, fixed: 600000 }).left, 0);
    near(calculatePickupPoint({ turnover: 1000, fee: 0 }).breakEven, 0);
  },
  'Кофейня: остаток, точка безубыточности, окупаемость': () => {
    const r = calculateShop({ perDay: 60, price: 1600, cost: 520, fixed: 1268000, invest: 10000000 });
    near(r.left, 531650); near(r.breakEven, 43); near(r.payback, 19);
    const loss = calculateShop({ perDay: 60, price: 500, cost: 520, fixed: 1000, invest: 1000 });
    assert(loss.left < 0 && loss.breakEven === 0 && loss.payback === 0);
  },
  'Рабочих дней в 2027 году — 247': () => assert.equal(WORKDAYS[2027].reduce((a, b) => a + b), 247),
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log(`✅ ${name}`); } catch (err) { failed++; console.error(`❌ ${name}\n${err.message}`); }
}
console.log(`\nИтого: ${Object.keys(tests).length - failed} пройдено, ${failed} не пройдено`);
if (failed) process.exit(1);
