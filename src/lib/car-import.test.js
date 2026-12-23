// Ожидаемые суммы посчитаны вручную; первый пример — из разбора autohome.kz.
import assert from 'node:assert/strict';
import { calculateCarImport, customsEur, recyclingFee, registrationMrp } from './car-import.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.5, `ожидалось ${expected}, получено ${actual}`);
const base = { year: 2027, month: 0, madeYear: 2026, madeMonth: 5, cc: 1499, price: 12000, rate: 500, eurRate: 500 };

const tests = {
  'Пример autohome.kz: 15 000 $, 1 998 см³, 2025 год выпуска': () => {
    const r = calculateCarImport({ ...base, year: 2026, month: 11, madeYear: 2025, cc: 1998, price: 15000, rate: 500, eurRate: 550 });
    near(r.customs, 3846150); assert.equal(r.byVolume, true);
    near(r.fee, 25950); near(r.recycling, 756875); near(r.registration, 1081.25);
    near(calculateCarImport({ ...base, year: 2026, month: 11, madeYear: 2022, madeMonth: 11, cc: 1998, price: 15000, rate: 500, eurRate: 550 }).customs, 2967030);
  },
  'Процент или минимум за см³ — что больше': () => {
    near(customsEur({ priceEur: 8500, cc: 1000 }), 4590);
    near(customsEur({ priceEur: 8501, cc: 1000 }), 4080.48);
    near(customsEur({ priceEur: 9000, cc: 2000 }), 7000);
    near(customsEur({ priceEur: 200000, cc: 6000 }), 120000);
  },
  'Границы объёма для машин 3–5 лет': () => {
    near(customsEur({ cc: 2300, used: true }), 6210); near(customsEur({ cc: 2301, used: true }), 6903);
    near(customsEur({ cc: 1000, used: true }), 1500); near(customsEur({ cc: 3001, used: true }), 10803.6);
  },
  'Утильсбор 2027 года': () => {
    for (const [cc, sum] of [[1000, 351975], [2000, 821275], [3000, 1173250], [3001, 2698475]]) near(recyclingFee(cc, 4693), sum);
  },
  'Регистрация по году выпуска': () => {
    assert.deepEqual([0, 1, 2, 3, 9].map((n) => registrationMrp(n)), [0.25, 0.25, 50, 500, 500]);
    assert.deepEqual([1, 2, 3].map((n) => registrationMrp(n, true)), [0.25, 25, 250]);
  },
  'Возраст: 36, 37, 60 и 61 месяц': () => {
    const at = (madeYear, madeMonth) => calculateCarImport({ ...base, madeYear, madeMonth });
    assert.equal(at(2024, 0).used, false); assert.equal(at(2024, 0).boundary, true);
    assert.equal(at(2023, 11).used, true); assert.equal(at(2022, 0).status, 'ok'); assert.equal(at(2021, 11).status, 'too-old');
  },
  'Машине меньше 3 лет, но регистрация уже 500 МРП': () => {
    const r = calculateCarImport({ ...base, madeYear: 2024, madeMonth: 10 });
    assert.equal(r.used, false); near(r.registration, 2346500);
  },
  'Электромобиль: 31%, без утильсбора': () => {
    const r = calculateCarImport({ ...base, electric: true, cc: 0, price: 20000 });
    near(r.customs, 3100000); near(r.total, 3100000 + 1173.25);
  },
  'Валюта покупки пересчитывается в евро': () => {
    near(calculateCarImport({ ...base, price: 100000, rate: 60 }).total, calculateCarImport(base).total);
  },
  'Пустые и будущие значения не считаются': () => {
    for (const bad of [{ price: 0 }, { cc: 0 }, { eurRate: 0 }, { madeYear: 2027, madeMonth: 3 }, { madeYear: NaN }])
      assert.equal(calculateCarImport({ ...base, ...bad }).status, 'incomplete');
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log(`✓ ${name}`); } catch (error) { failed++; console.error(`✗ ${name}\n  ${error.message}`); }
}
console.log(`Ввоз авто: ${Object.keys(tests).length - failed} прошло, ${failed} упало`);
process.exit(failed ? 1 : 0);
