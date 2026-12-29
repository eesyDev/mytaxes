// src/lib/salary-calc.test.js
// Юнит-тесты на calculateSalary. Можно запускать через Node.js или Jest.

import { calculateSalary, calculateGrossFromNet } from './salary-calc.js';

function assertEqual(actual, expected, message) {
  const diff = Math.abs(actual - expected);
  if (diff > 0.01) {
    throw new Error(
      `${message}\n  Ожидалось: ${expected}\n  Получено:  ${actual}\n  Разница:   ${diff}`
    );
  }
}

function runTests() {
  let passed = 0;
  let failed = 0;

  const tests = [
    {
      name: 'Базовый: 300 000, РК, ОУР, вычет 30 МРП, в штате',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: {},
        },
      },
      expected: {
        opv: 30_000,
        vosms: 6_000,
        ipn: 13_425,
        naRuki: 250_575,
        so: 13_500,
        oosms: 9_000,
        opvr: 10_500,
        sn: 15_840,
        employerCost: 48_840,
        totalCost: 348_840,
      },
    },
    {
      name: 'Без вычета: 300 000, без 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: {},
          residency: 'residentRK',
        },
      },
      expected: {
        ipn: 26_400,
        naRuki: 237_600,
      },
    },
    {
      name: 'Низкая зп: 85 000, вычет 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 85_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
        },
      },
      expected: {
        ipn: 0,
        naRuki: 74_800,
        so: 4_250,
        oosms: 2_550,
        opvr: 2_975,
      },
    },
    {
      name: 'Полная стоимость найма: 500 000',
      params: {
        incomeItems: [{ type: 'salary', amount: 500_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
        },
      },
      expected: {
        employerCost: 81_400,
        totalCost: 581_400,
      },
    },
    {
      name: 'Пенсионер: 300 000, ОУР, вычет 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: { pensioner: true },
        },
      },
      expected: {
        opv: 0,
        vosms: 0,
        so: 0,
        oosms: 0,
        opvr: 0,
        ipn: 17_025,          // (300 000 - 129 750) * 10%
        naRuki: 282_975,      // 300 000 - 17 025
        sn: 15_840,
        employerCost: 15_840, // только СН
        totalCost: 315_840,
      },
    },
    {
      name: 'ГПХ: 300 000, без вычетов',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          gph: true,
          deductions: {},
          residency: 'residentRK',
        },
      },
      expected: {
        opv: 30_000,
        vosms: 6_000,
        so: 13_500,           // удержано из дохода
        ipn: 26_400,          // (300 000 - 30 000 - 6 000) * 10%
        naRuki: 224_100,      // 300 000 - 30 000 - 6 000 - 13 500 - 26 400
        opvr: 0,
        oosms: 0,
        sn: 0,
        employerCost: 0,
        totalCost: 300_000,
      },
    },
    {
      name: 'Инвалид I/II: 300 000, ОУР, вычет 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: { disabled: 'I' },
        },
      },
      expected: {
        opv: 0,
        vosms: 0,
        opvr: 0,
        so: 13_500,
        oosms: 9_000,         // стандартно (не 0)
        sn: 15_840,
        ipn: 0,               // вычет 30 + 5000 МРП обнуляет базу
        naRuki: 300_000,
        employerCost: 38_340, // so + oosms + sn
      },
    },
    {
      name: 'Студент: 300 000, ОУР, вычет 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: { student: true },
        },
      },
      expected: {
        opv: 30_000,
        vosms: 0,
        oosms: 0,             // работодатель не платит
        so: 13_500,
        opvr: 10_500,
        sn: 15_840,
        ipn: 14_025,          // (300 000 - 30 000 - 0 - 129 750) * 10% — у студента ВОСМС=0, база ИПН выше
        naRuki: 255_975,      // 300 000 - 30 000 - 14 025
        employerCost: 39_840, // so + opvr + sn (без oosms)
      },
    },
    {
      name: 'Astana Hub: 300 000, ОУР, вычет 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: { astanaHub: true },
        },
      },
      expected: {
        ipn: 0,
        sn: 0,
        opv: 30_000,
        vosms: 6_000,
        so: 13_500,
        oosms: 9_000,
        opvr: 10_500,
        naRuki: 264_000,      // 300 000 - 30 000 - 6 000 (СО платит работодатель сверху, ИПН=0)
        employerCost: 33_000, // so + oosms + opvr
      },
    },
    {
      name: 'Упрощёнка: 300 000, вычет 30 МРП',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'simplified',
          deductions: { ded30: true },
          residency: 'residentRK',
        },
      },
      expected: {
        sn: 0,
        ipn: 13_425,
        employerCost: 33_000, // opvr + so + oosms (без СН)
      },
    },
    {
      name: 'Нерезидент (третьи страны): 300 000',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          residency: 'nonResident',
        },
      },
      expected: {
        opv: 0,
        vosms: 0,
        ipn: 60_000,          // 300 000 * 20%
        naRuki: 240_000,
        so: 0,                // нерезидент — СО не начисляется
        oosms: 0,             // нерезидент — ООСМС не начисляется
        opvr: 0,              // нерезидент — ОПВР 0
        sn: 15_840,           // СН остаётся
        employerCost: 15_840, // только СН
      },
    },
    {
      name: 'Нерезидент + Astana Hub: статус не применяется (СН остаётся)',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          residency: 'nonResident',
          statuses: { astanaHub: true },
        },
      },
      expected: {
        ipn: 60_000,          // плоский ИПН нерезидента, льгота Astana Hub не действует
        sn: 15_840,           // СН НЕ обнуляется у нерезидента
        so: 0,
        oosms: 0,
        opvr: 0,
        employerCost: 15_840, // только СН
      },
    },
    {
      name: 'ЕАЭС постоянно (резидент): 300 000 — как гражданин РК',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'eaesPermanent',
        },
      },
      expected: {
        opv: 30_000,
        vosms: 6_000,
        ipn: 13_425,
        naRuki: 250_575,
        employerCost: 48_840,
      },
    },
    {
      name: 'Нерезидент с дивидендами: зп 300 000 + дивиденды 1 000 000',
      params: {
        incomeItems: [
          { type: 'salary', amount: 300_000 },
          { type: 'dividend', amount: 1_000_000 },
        ],
        options: { employerMode: 'our', residency: 'nonResident' },
      },
      expected: {
        // трудовой доход 20% + дивиденды 15% (у источника, не по трудовой ставке)
        ipn: 210_000,         // 300 000*20% + 1 000 000*15%
      },
    },
    {
      name: 'ЕАЭС временно (нерезидент): 300 000 — ИПН 10%',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          residency: 'eaesTemp',
        },
      },
      expected: {
        opv: 0,
        vosms: 0,
        ipn: 30_000,          // 300 000 * 10% (без вычетов)
        naRuki: 270_000,
        so: 0,
        oosms: 0,
        opvr: 0,
        sn: 15_840,           // СН остаётся
        employerCost: 15_840,
      },
    },
    {
      name: 'Только дивиденды (без зарплаты): 1 000 000',
      params: {
        incomeItems: [{ type: 'dividend', amount: 1_000_000 }],
        options: { employerMode: 'our', residency: 'residentRK' },
      },
      expected: {
        opv: 0,
        vosms: 0,
        ipn: 50_000,          // 5% с дивидендов
        so: 0,                // нет зарплаты — база работодателя не начисляется
        oosms: 0,
        opvr: 0,
        sn: 0,
        employerCost: 0,
        naRuki: 950_000,
        totalCost: 1_000_000,
      },
    },
    {
      name: 'Многодетная мать: 300 000 — освобождение от ИПН',
      params: {
        incomeItems: [{ type: 'salary', amount: 300_000 }],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: { manyChildrenMother: true },
        },
      },
      expected: {
        ipn: 0,               // освобождение от ИПН
        opv: 30_000,          // взносы удерживаются как обычно
        vosms: 6_000,
        so: 13_500,
        oosms: 9_000,
        opvr: 10_500,
        sn: 15_840,
        naRuki: 264_000,      // 300 000 - 30 000 - 6 000
      },
    },
    {
      name: 'Полный месяц: оклад 40 000 — мин. базы применяются',
      params: {
        incomeItems: [{ type: 'salary', amount: 40_000 }],
        options: { employerMode: 'our', residency: 'residentRK' },
      },
      expected: {
        so: 4_250,            // мин. база 1 МЗП
        opvr: 2_975,
        oosms: 2_550,
        sn: 3_633,
        employerCost: 13_408,
      },
    },
    {
      name: 'Неполный месяц: оклад 40 000 — мин. базы отменяются',
      params: {
        incomeItems: [{ type: 'salary', amount: 40_000 }],
        options: { employerMode: 'our', residency: 'residentRK', partialMonth: true },
      },
      expected: {
        so: 1_800,            // 5% от (40 000 - 4 000), без мин. базы
        opvr: 1_400,          // 3.5% от 40 000
        oosms: 1_200,         // 3% от 40 000
        sn: 2_112,            // 6% от (40 000 - 4 000 - 800)
        employerCost: 6_512,
      },
    },
    {
      name: 'Astana Hub с дивидендами: зп 300 000 + дивиденды 1 000 000',
      params: {
        incomeItems: [
          { type: 'salary', amount: 300_000 },
          { type: 'dividend', amount: 1_000_000 },
        ],
        options: {
          employerMode: 'our',
          deductions: { ded30: true },
          residency: 'residentRK',
          statuses: { astanaHub: true },
        },
      },
      expected: {
        ipn: 50_000,          // зарплатный ИПН освобождён, дивиденды 5% = 50 000
      },
    },
  ];

  for (const test of tests) {
    try {
      const result = calculateSalary(test.params);
      const exp = test.expected;

      if (exp.opv !== undefined) assertEqual(result.employee.opv, exp.opv, `${test.name} — ОПВ`);
      if (exp.vosms !== undefined) assertEqual(result.employee.vosms, exp.vosms, `${test.name} — ВОСМС`);
      // СО может удерживаться у работника (ГПХ) либо платиться работодателем (штат) —
      // сверяем суммарную величину независимо от стороны.
      if (exp.so !== undefined) assertEqual(result.employee.so + result.employer.so, exp.so, `${test.name} — СО (всего)`);
      if (exp.ipn !== undefined) assertEqual(result.employee.ipn, exp.ipn, `${test.name} — ИПН`);
      if (exp.naRuki !== undefined) assertEqual(result.naRuki, exp.naRuki, `${test.name} — На руки`);
      if (exp.opvr !== undefined) assertEqual(result.employer.opvr, exp.opvr, `${test.name} — ОПВР`);
      if (exp.oosms !== undefined) assertEqual(result.employer.oosms, exp.oosms, `${test.name} — ООСМС`);
      if (exp.sn !== undefined) assertEqual(result.employer.sn, exp.sn, `${test.name} — СН`);
      if (exp.employerCost !== undefined) assertEqual(result.employer.employerCost, exp.employerCost, `${test.name} — Расходы работодателя`);
      if (exp.totalCost !== undefined) assertEqual(result.totalCost, exp.totalCost, `${test.name} — Полная стоимость`);

      console.log(`✅ ${test.name}`);
      passed++;
    } catch (err) {
      console.error(`❌ ${test.name}`);
      console.error(err.message);
      failed++;
    }
  }

  // ─── Обратный расчёт: round-trip прямой(обратный(net)) ≈ net ───
  const reverseCases = [
    { net: 250_575, options: { deductions: { ded30: true }, residency: 'residentRK' } },
    { net: 237_600, options: { deductions: {}, residency: 'residentRK' } },
    { net: 240_000, options: { residency: 'nonResident' } },        // 20% flat
    { net: 500_000, options: { statuses: { astanaHub: true } } },    // ИПН = 0
    { net: 300_000, options: { gph: true } },                        // СО удержано у исполнителя
    { net: 1_200_000, options: { deductions: { ded30: true } } },    // выше лимитов баз
    { net: 0, options: {} },                                          // край: 0 на руки → 0 оклад
  ];

  for (const { net, options } of reverseCases) {
    const name = `Обратный: на руки ${net.toLocaleString('ru-RU')}`;
    try {
      const r = calculateGrossFromNet(net, options);
      // Прямой прогон найденного оклада должен вернуть исходную сумму на руки.
      const forward = calculateSalary({
        incomeItems: [{ type: 'salary', amount: r.grossSalary }],
        options,
      });
      assertEqual(forward.naRuki, net, `${name} — round-trip`);
      if (net === 0) assertEqual(r.grossSalary, 0, `${name} — нулевой оклад`);
      console.log(`✅ ${name} → оклад ${Math.round(r.grossSalary).toLocaleString('ru-RU')}`);
      passed++;
    } catch (err) {
      console.error(`❌ ${name}`);
      console.error(err.message);
      failed++;
    }
  }

  // ─── Больничный облагается как зарплата ───
  try {
    const sick = calculateSalary({ incomeItems: [{ type: 'sick', amount: 117_325 }], options: { year: 2027 } });
    assertEqual(sick.employee.opv, 11_732.5, 'больничный — ОПВ');
    assertEqual(sick.employee.vosms, 2_346.5, 'больничный — ВОСМС');
    assertEqual(sick.naRuki, 92_921.4, 'больничный — на руки');
    const options = { year: 2027, deductions: { ded30: true } };
    const mixed = calculateSalary({ incomeItems: [{ type: 'salary', amount: 200_000 }, { type: 'sick', amount: 100_000 }], options });
    const plain = calculateSalary({ incomeItems: [{ type: 'salary', amount: 300_000 }], options });
    assertEqual(mixed.naRuki, plain.naRuki, 'зарплата + больничный — на руки');
    assertEqual(mixed.totalCost, plain.totalCost, 'зарплата + больничный — расходы работодателя');
    console.log('✅ Больничный облагается как зарплата');
    passed++;
  } catch (err) {
    console.error('❌ Больничный облагается как зарплата');
    console.error(err.message);
    failed++;
  }

  // ─── Предел больничного 25 МРП за месяц ───
  try {
    const sick = (amount, options) => calculateSalary({ incomeItems: [{ type: 'sick', amount }], options });
    assertEqual(sick(300_000, { year: 2027 }).gross, 117_325, 'предел 2027');
    assertEqual(sick(300_000, { year: 2026 }).gross, 108_125, 'предел 2026');
    assertEqual(sick(300_000, { year: 2027 }).sickCut, 182_675, 'сколько срезано');
    assertEqual(sick(100_000, { year: 2027 }).sickCut, 0, 'ниже предела не режем');
    assertEqual(sick(300_000, { year: 2027, sickNoLimit: true }).gross, 300_000, 'особый случай без предела');
    const parts = calculateSalary({ incomeItems: [{ type: 'sick', amount: 100_000 }, { type: 'sick', amount: 100_000 }, { type: 'salary', amount: 200_000 }], options: { year: 2027 } });
    assertEqual(parts.gross, 317_325, 'предел общий на месяц, зарплату не трогает');
    console.log('✅ Больничный не больше 25 МРП за месяц');
    passed++;
  } catch (err) {
    console.error('❌ Больничный не больше 25 МРП за месяц');
    console.error(err.message);
    failed++;
  }

  console.log(`\nИтого: ${passed} пройдено, ${failed} не пройдено`);
  if (failed > 0) process.exit(1);
}

runTests();
