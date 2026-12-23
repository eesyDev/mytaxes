import assert from 'node:assert/strict';
import { amountInWords, isTaxId, isIban, totals, invoiceHtml, actHtml, contractHtml, checkDocument, longDate } from './documents.js';

const doc = (over = {}) => ({
  number: '7', date: '2027-01-15', vat: '', contractNumber: '3', contractDate: '2027-01-10', city: 'Алматы', start: '2027-01-10', end: '2027-02-10',
  seller: { kind: 'ip', name: 'ИП Пример', id: '971240001315', iban: 'KZ86125KZT5004100100', bik: 'TESTKZKA', bank: 'АО «Банк»' },
  buyer: { kind: 'too', name: 'ТОО «Ромашка»', id: '940140000385' },
  items: [{ name: 'Дизайн', qty: '2', unit: 'шт.', price: '58000' }], ...over,
});
const tests = {
  'Сумма прописью': () => {
    assert.equal(amountInWords(116000), 'Сто шестнадцать тысяч тенге 00 тиын');
    assert.equal(amountInWords(1), 'Один тенге 00 тиын');
    assert.equal(amountInWords(0), 'Ноль тенге 00 тиын');
    assert.equal(amountInWords(21002.5), 'Двадцать одна тысяча два тенге 50 тиын');
    assert.equal(amountInWords(2012000), 'Два миллиона двенадцать тысяч тенге 00 тиын');
    assert.equal(amountInWords(1000000), 'Один миллион тенге 00 тиын');
    assert.equal(amountInWords(5011342.07), 'Пять миллионов одиннадцать тысяч триста сорок два тенге 07 тиын');
    assert.equal(amountInWords(0.999), 'Один тенге 00 тиын');
  },
  'ИИН, БИН и счёт': () => {
    assert.ok(isTaxId('971240001315')); assert.ok(isTaxId('940140000385'));
    assert.ok(!isTaxId('971240001316')); assert.ok(!isTaxId('123'));
    assert.ok(isIban('KZ86 125K ZT50 0410 0100')); assert.ok(!isIban('KZ86125KZT5004100101')); assert.ok(!isIban('KZ86'));
  },
  'Итоги и НДС внутри суммы': () => {
    const t = totals([{ name: 'а', qty: '2', price: '58 000' }, { name: 'б', qty: '1,5', price: '0,1' }], '16');
    assert.equal(t.total, 116000.15); assert.equal(t.vat, 16000.02);
    assert.equal(totals([{ name: 'а', qty: 3, price: 33.35 }]).total, 100.05);
    assert.equal(totals([{ name: '', qty: 1, price: '' }]).rows.length, 0);
  },
  'Счёт': () => {
    const h = invoiceHtml(doc({ vat: '16' }));
    for (const s of ['Счёт на оплату № 7 от 15 января 2027 г.', 'KZ86125KZT5004100100', 'В том числе НДС 16%:', 'Сто шестнадцать тысяч', '<b>19</b>']) assert.ok(h.includes(s), s);
  },
  'Акт сохраняет все графы Р-1': () => {
    const h = actHtml(doc());
    for (const s of ['Форма Р-1', 'Приложение 50', 'Единица измерения', 'Сведения об отчёте', 'цена за единицу', 'Дата выполнения', 'запасов, полученных от заказчика: нет', 'Сдал (Исполнитель)', 'Принял (Заказчик)', 'М.П.', '№ 3 от 10 января 2027 г.']) assert.ok(h.includes(s), s);
  },
  'Договор: налоги зависят от исполнителя': () => {
    const ip = contractHtml(doc());
    assert.ok(ip.includes('Заказчик их не удерживает') && !ip.includes('налоговый агент'));
    const person = contractHtml(doc({ vat: '16', seller: { ...doc().seller, kind: 'person' } }));
    assert.ok(person.includes('как налоговый агент') && !person.includes('НДС'));
  },
  'Ввод экранируется': () => {
    const bad = '<img src=x onerror=alert(1)>';
    const d = doc({ number: bad, note: bad, extra: bad, result: bad, city: bad, report: bad, stock: bad, attachment: bad, knp: bad, items: [{ name: bad, unit: bad, dates: bad, qty: 1, price: 1 }],
      seller: Object.fromEntries(['name', 'id', 'address', 'phone', 'iban', 'bank', 'bik', 'signer', 'position'].map((k) => [k, bad])), buyer: Object.fromEntries(['name', 'id', 'address', 'phone', 'signer', 'basis', 'position'].map((k) => [k, bad])) });
    for (const f of [invoiceHtml, actHtml, contractHtml]) assert.ok(!f(d).includes('<img'));
  },
  'Пустая форма и подсказки': () => {
    const e = { seller: { kind: 'ip' }, buyer: { kind: 'too' }, items: [] };
    for (const f of [invoiceHtml, actHtml, contractHtml]) assert.ok(!/undefined|NaN|null/.test(f(e)));
    assert.match(checkDocument('invoice', e)[0], /название поставщика.*номер счёта/);
    assert.deepEqual(checkDocument('contract', doc()), []);
    assert.match(checkDocument('act', doc({ date: '2027-01-01' }))[0], /раньше договора/);
    assert.match(longDate(''), /___/);
  },
};
let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); console.log(`✅ ${name}`); } catch (err) { failed++; console.error(`❌ ${name}\n${err.message}`); }
}
console.log(`\nИтого: ${Object.keys(tests).length - failed} пройдено, ${failed} не пройдено`);
if (failed) process.exit(1);
