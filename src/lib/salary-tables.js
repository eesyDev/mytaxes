// Таблицы «оклад → на руки» и «на руки → оклад» на 2027 год для русской и казахской страниц.
import { calculateSalary, calculateGrossFromNet } from './salary-calc.js';

const sums = [110000, 150000, 200000, 250000, 300000, 350000, 400000, 450000, 500000, 600000, 700000, 800000, 900000, 1000000];
const options = (ded30, employerMode = 'our', year = 2027) => ({ year, employerMode, deductions: { ded30 } });
const direct = (amount, year = 2027) => calculateSalary({ incomeItems: [{ type: 'salary', amount }], options: options(true, 'our', year) });

export function salaryTables() {
  const byGross = sums.map((gross) => {
    const r = direct(gross);
    return { gross, funds: r.employee.opv + r.employee.vosms, ipn: r.employee.ipn, net: r.naRuki, plus: r.naRuki - direct(gross, 2026).naRuki };
  });
  const byNet = sums.slice(1).map((net) => {
    const r = calculateGrossFromNet(net, options(true));
    return { net, gross: r.grossSalary, noDeduction: calculateGrossFromNet(net, options(false)).grossSalary, our: r.totalCost, simplified: calculateGrossFromNet(net, options(true, 'simplified')).totalCost };
  });
  return { byGross, byNet };
}
