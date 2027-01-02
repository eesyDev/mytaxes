// Сколько ИП платит банку в месяц и за год. Тарифы лежат в src/data/bank-tariffs.json.
const clamp = (n, max = Infinity) => Math.min(Math.max(Number(n) || 0, 0), max);
const isKnown = (rate) => rate?.verified === true && typeof rate.value === 'number';

// Банк попадает в рейтинг, только если подтверждены все его ставки.
export const isVerified = (bank) =>
  [bank.rates, bank.large, bank.intro].every((group) => Object.values(group ?? {}).every(isKnown));

export function normalizeInput(input) {
  const qrShare = clamp(input.qrShare, 100);
  return {
    revenue: clamp(input.revenue),
    qrShare,
    cardShare: clamp(input.cardShare, 100 - qrShare),
    payments: Math.floor(clamp(input.payments)),
    cash: clamp(input.cash),
    otherBank: Boolean(input.otherBank),
  };
}

const hasIntro = (bank, today) => bank.introMonths > 0 && !(bank.introUntil && today > bank.introUntil);

// phase: 'intro' — льготный период, 'regular' — обычная цена.
export function monthlyCost(bank, rawInput, { phase = 'regular', largeTurnover = 45_000_000, today = '' } = {}) {
  const input = normalizeInput(rawInput);
  const rates = {
    ...bank.rates,
    ...(input.revenue * 12 >= largeTurnover ? bank.large : {}),
    ...(phase === 'intro' && hasIntro(bank, today) ? bank.intro : {}),
  };
  const v = (key) => rates[key]?.value ?? 0;
  const payer = input.otherBank ? 'Other' : 'Own';
  const overLimit = Math.max(0, input.cash - v('cashFree'));
  const lines = {
    fee: v('fee'),
    receipts: input.revenue * v('receiptsPercent') / 100,
    qr: input.revenue * input.qrShare / 100 * v(`qr${payer}`) / 100,
    card: input.revenue * input.cardShare / 100 * v(`card${payer}`) / 100,
    payments: Math.max(0, input.payments - v('paymentsFree')) * v('paymentPrice'),
    cash: overLimit > 0 ? Math.max(overLimit * v('cashPercent') / 100, v('cashMin')) + v('cashFixed') : 0,
  };
  return { lines, total: Object.values(lines).reduce((sum, n) => sum + n, 0) };
}

// firstMonths: месяц считаем по льготе, а год — как первый год: льготные месяцы плюс обычные.
export function bankCost(bank, input, { firstMonths = false, ...options } = {}) {
  const regular = monthlyCost(bank, input, { ...options, phase: 'regular' });
  if (!firstMonths || !hasIntro(bank, options.today ?? '')) return { ...regular, year: regular.total * 12 };
  const intro = monthlyCost(bank, input, { ...options, phase: 'intro' });
  return { ...intro, year: intro.total * bank.introMonths + regular.total * (12 - bank.introMonths) };
}

// Сортировка только по цене за месяц, при равенстве — за год. partnerUrl здесь не участвует.
export function rankBanks(banks, input, options) {
  const ranked = banks.filter(isVerified)
    .map((bank) => ({ bank, ...bankCost(bank, input, options) }))
    .sort((a, b) => a.total - b.total || a.year - b.year);
  return { ranked, pending: banks.filter((bank) => !isVerified(bank)) };
}
