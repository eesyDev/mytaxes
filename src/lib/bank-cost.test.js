// Ожидаемые суммы посчитаны вручную по тарифам банков.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bankCost, isVerified, normalizeInput, rankBanks } from './bank-cost.js';

const { banks, checkedAt } = JSON.parse(readFileSync(new URL('../data/bank-tariffs.json', import.meta.url), 'utf8'));
const get = (id) => banks.find((b) => b.id === id);
const today = '2027-01-02';
const base = { revenue: 1_000_000, qrShare: 100, cardShare: 0, payments: 0, cash: 0 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `ожидалось ${b}, получено ${a}`);
const month = (id, extra = {}, options = {}) => bankCost(get(id), { ...base, ...extra }, { today, ...options }).total;
const year = (id, extra = {}, options = {}) => bankCost(get(id), { ...base, ...extra }, { today, ...options }).year;
const first = { firstMonths: true };

const tests = {
  'Kaspi Pay: 1 млн по QR после первого месяца — 11 450 ₸': () => { near(month('kaspi'), 11450); near(year('kaspi'), 137400); },
  'Kaspi Pay: первый месяц без абонплаты, первый год с 11 обычными': () => {
    near(month('kaspi', {}, first), 9500); near(year('kaspi', {}, first), 9500 + 11 * 11450);
  },
  'Числа из статьи': () => {
    near(month('halyk-salem', {}, first), 6500); near(month('halyk-salem'), 7500);
    near(month('freedom'), 7000); near(month('freedom-business'), 5000); near(month('forte'), 7000);
    near(year('kaspi') - year('halyk-salem'), 47400);
    const other = { otherBank: true };
    near(month('kaspi', other), 15450); near(month('halyk-salem', other), 15000);
    near(month('freedom-business', other), 11000); near(month('freedom', other), 13000); near(month('forte', other), 14000);
    near(month('kaspi', { qrShare: 0 }), 1950); near(month('bcc-free', { qrShare: 0 }), 10000);
  },
  'Платежи сверх лимита': () => {
    near(month('freedom', { qrShare: 0, payments: 10 }), 2000); near(month('freedom', { qrShare: 0, payments: 30 }), 7800);
    near(month('freedom-business', { qrShare: 0, payments: 51 }), 250); near(month('kaspi', { qrShare: 0, payments: 500 }), 1950);
  },
  'Снятие: процент только с превышения, минимум и надбавка': () => {
    near(month('kaspi', { qrShare: 0, cash: 1_000_000 }), 1950); near(month('kaspi', { qrShare: 0, cash: 1_500_000 }), 1950 + 4750);
    near(month('forte', { qrShare: 0, cash: 1_010_000 }), 2000 + 500); near(month('freedom', { qrShare: 0, cash: 1_000_000 }), 2000 + 2500);
  },
  'Оборот от 45 млн в год включает другие ставки': () => {
    const input = { qrShare: 0, cardShare: 100 };
    near(month('halyk-salem', { ...input, revenue: 3_749_999 }), 2500 + 3_749_999 * 0.008);
    near(month('halyk-salem', { ...input, revenue: 3_750_000 }), 2500 + 37500);
    near(month('bcc-free', { ...input, revenue: 4_000_000 }), 40000 + 40000);
  },
  'Акция Forte заканчивается 01.03.2027': () => {
    near(month('forte', {}, first), 4000); near(year('forte', {}, first), 2 * 4000 + 10 * 7000);
    near(month('forte', {}, { ...first, today: '2027-03-02' }), 7000);
  },
  'Неподтверждённые банки не попадают в рейтинг': () => {
    const { ranked, pending } = rankBanks(banks, base, { today });
    assert.deepEqual(pending.map((b) => b.id), ['bcc-optimal', 'bereke']);
    assert.equal(ranked.length + pending.length, banks.length);
    const broken = structuredClone(get('kaspi')); broken.rates.fee.verified = false;
    assert.equal(isVerified(broken), false);
  },
  'Порядок по цене, партнёрская ссылка его не меняет': () => {
    const order = (list) => rankBanks(list, base, { today }).ranked.map((r) => r.bank.id);
    const totals = rankBanks(banks, base, { today }).ranked.map((r) => r.total);
    assert.deepEqual(totals, [...totals].sort((a, b) => a - b));
    assert.deepEqual(order(banks.map((b) => (b.id === 'kaspi' ? { ...b, partnerUrl: 'https://example.com' } : b))), order(banks));
  },
  'Ввод: доли не больше 100%, пустое и отрицательное — ноль': () => {
    assert.equal(normalizeInput({ qrShare: 80, cardShare: 50 }).cardShare, 20);
    assert.deepEqual(normalizeInput({ revenue: -5, payments: NaN }), { revenue: 0, qrShare: 0, cardShare: 0, payments: 0, cash: 0, otherBank: false });
  },
  'У каждой ставки есть источник, дата и отметка': () => {
    for (const b of banks) for (const rate of [b.rates, b.large, b.intro].flatMap((g) => Object.values(g))) {
      assert.match(rate.sourceUrl, /^https:\/\//); assert.match(rate.checkedAt, /^\d{4}-\d\d-\d\d$/); assert.equal(typeof rate.verified, 'boolean');
      if (rate.verified) assert.equal(typeof rate.value, 'number');
    }
    assert.match(checkedAt, /^\d{4}-\d\d-\d\d$/);
  },
};
for (const [name, test] of Object.entries(tests)) { test(); console.log(`✓ ${name}`); }
