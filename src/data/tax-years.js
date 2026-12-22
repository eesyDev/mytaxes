// Показатели по годам для калькуляторов. 2026 — из tax-rates-2026.js, 2027 — закон о республиканском
// бюджете от 30.11.2026 № 14-І (ст. 8) и ст. 251 Социального кодекса (ОПВР 4,5%).
import { MRP, MZP, DEDUCTIONS, RATES, LIMITS } from './tax-rates-2026.js';
import { PLANNING_2027 } from './planning-2027.js';

const { mrp, mzp, opvr } = PLANNING_2027;

export const TAX_YEARS = {
  2026: { MRP, MZP, DEDUCTIONS, RATES, LIMITS },
  2027: {
    MRP: mrp,
    MZP: mzp,
    DEDUCTIONS: { base: 30 * mrp, disab12: 5000 * mrp, disab3: 882 * mrp },
    RATES: { ...RATES, opvr },
    LIMITS: {
      opvMaxBase: 50 * mzp,
      vosmsMaxBase: 20 * mzp,
      opvrMinBase: mzp,
      opvrMaxBase: 50 * mzp,
      soMinBase: mzp,
      soMaxBase: 7 * mzp,
      oosmsMinBase: mzp,
      oosmsMaxBase: 40 * mzp,
      snMinBase: 14 * mrp,
    },
  },
};

export const YEARS_LABEL = '2026–2027';

// Рабочие дни по месяцам, пятидневка. 2027 — по закону о праздниках, до приказа о переносах.
export const WORKDAYS = {
  2026: [19, 20, 18, 22, 17, 22, 22, 21, 22, 21, 21, 22],
  2027: [18, 20, 18, 22, 18, 22, 21, 22, 22, 20, 22, 22],
};

// Год по умолчанию: текущий, если он есть в таблице, иначе ближайший.
export function defaultYear(now = new Date()) {
  return Math.min(Math.max(now.getFullYear(), 2026), 2027);
}
