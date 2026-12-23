// Счёт, акт Р-1 и договор услуг: чистые функции, собирают HTML документа из полей формы.
// Акт повторяет форму Р-1 (прил. 50 к приказу Минфина от 20.12.2012 № 562): графы можно добавлять, но не убирать.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const BLANK = '____________';
const LONG = '______________________________';
const text = (v, blank = BLANK) => esc(String(v ?? '').trim()) || blank;
const has = (v) => String(v ?? '').trim() !== '';
const number = (v) => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export function longDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return m ? `${Number(m[3])} ${MONTHS[m[2] - 1]} ${m[1]} г.` : '«___» __________ 20__ г.';
}
export const amount = (n) => n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const quantity = (n) => n.toLocaleString('ru-RU', { maximumFractionDigits: 3 });

// ─── Сумма прописью ───
const ONES = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать',
  'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
const SCALES = [null, ['тысяча', 'тысячи', 'тысяч'], ['миллион', 'миллиона', 'миллионов'], ['миллиард', 'миллиарда', 'миллиардов']];
const plural = (n, forms) => (n % 100 > 10 && n % 100 < 20 ? forms[2] : n % 10 === 1 ? forms[0] : n % 10 > 1 && n % 10 < 5 ? forms[1] : forms[2]);
function triad(n, feminine) {
  const rest = n % 100;
  const words = [HUNDREDS[Math.floor(n / 100)]];
  if (rest < 20) words.push(ONES[rest]); else words.push(TENS[Math.floor(rest / 10)], ONES[rest % 10]);
  return words.filter(Boolean).map((w) => (feminine && w === 'один' ? 'одна' : feminine && w === 'два' ? 'две' : w));
}
export function amountInWords(value) {
  const cents = Math.round(value * 100);
  let whole = Math.floor(cents / 100);
  if (whole >= 1e12) return '';
  const words = [];
  for (let i = 0; whole > 0; i++, whole = Math.floor(whole / 1000)) {
    const part = whole % 1000;
    if (part) words.unshift(...triad(part, i === 1), ...(i ? [plural(part, SCALES[i])] : []));
  }
  const phrase = words.join(' ') || 'ноль';
  return `${phrase[0].toUpperCase()}${phrase.slice(1)} тенге ${String(cents % 100).padStart(2, '0')} тиын`;
}

// ─── Проверка реквизитов: ловит опечатки, существование не подтверждает ───
export function isTaxId(value) {
  const s = String(value).replace(/\s/g, '');
  if (!/^\d{12}$/.test(s)) return false;
  const d = [...s].map(Number);
  const control = (shift) => d.slice(0, 11).reduce((sum, x, i) => sum + x * ((i + shift) % 11 + 1), 0) % 11;
  let c = control(0);
  if (c === 10) c = control(2);
  return c === d[11];
}
export function isIban(value) {
  const s = String(value).replace(/\s/g, '').toUpperCase();
  if (!/^KZ\d{2}[A-Z0-9]{16}$/.test(s)) return false;
  return [...(s.slice(4) + s.slice(0, 4))].reduce((r, c) => Number(`${r}${parseInt(c, 36)}`) % 97, 0) === 1;
}

// ─── Расчёт ───
export function totals(items = [], vat = '') {
  const rows = items.filter((i) => has(i.name) || number(i.price)).map((i) => {
    const qty = number(i.qty);
    const price = number(i.price);
    return { name: i.name, unit: i.unit, dates: i.dates, qty, price, sum: round2(qty * price) };
  });
  const total = round2(rows.reduce((s, r) => s + r.sum, 0));
  const rate = number(vat);
  return { rows, total, qty: rows.reduce((s, r) => s + r.qty, 0), rate, vat: rate ? round2(total * rate / (100 + rate)) : 0 };
}

const idLabel = (p) => (p.kind === 'too' ? 'БИН' : 'ИИН');
export const kbe = (kind) => (kind === 'too' ? '17' : '19'); // резидент: 7 — негосударственная компания, 9 — ИП и физлицо
const party = (p) => [`<b>${text(p.name, LONG)}</b>`, `${idLabel(p)} ${text(p.id)}`, has(p.address) && esc(p.address), has(p.phone) && `тел. ${esc(p.phone)}`].filter(Boolean).join(', ');
const contractRef = (d) => (has(d.contractNumber) || has(d.contractDate) ? `№ ${text(d.contractNumber, 'б/н')} от ${longDate(d.contractDate)}` : '');
const vatLine = (t) => (t.rate ? `В том числе НДС ${t.rate}%` : 'Без НДС');

// ─── Счёт на оплату ───
export function invoiceHtml(d) {
  const t = totals(d.items, d.vat);
  const s = d.seller;
  return `
<table class="d-grid"><tbody>
<tr><td><small>Бенефициар</small><b>${text(s.name, LONG)}</b><br>${idLabel(s)} ${text(s.id)}</td><td><small>ИИК</small><b>${text(s.iban)}</b></td><td><small>КБе</small><b>${kbe(s.kind)}</b></td></tr>
<tr><td><small>Банк бенефициара</small>${text(s.bank, LONG)}</td><td><small>БИК</small><b>${text(s.bik)}</b></td><td><small>КНП</small>${text(d.knp, '____')}</td></tr>
</tbody></table>
<h1>Счёт на оплату № ${text(d.number, '___')} от ${longDate(d.date)}</h1>
<p><span class="d-key">Поставщик:</span> ${party(s)}</p>
<p><span class="d-key">Покупатель:</span> ${party(d.buyer)}</p>
${contractRef(d) ? `<p><span class="d-key">Договор:</span> ${contractRef(d)}</p>` : ''}
<table class="d-grid d-items"><thead><tr><th>№</th><th>Наименование</th><th>Кол-во</th><th>Ед.</th><th>Цена, ₸</th><th>Сумма, ₸</th></tr></thead><tbody>
${t.rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${text(r.name)}</td><td class="r">${quantity(r.qty)}</td><td class="c">${text(r.unit, '')}</td><td class="r">${amount(r.price)}</td><td class="r">${amount(r.sum)}</td></tr>`).join('') || '<tr><td class="c">1</td><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>'}
</tbody></table>
<table class="d-total"><tbody><tr><td>Итого:</td><td>${amount(t.total)}</td></tr><tr><td>${vatLine(t)}${t.rate ? ':' : ''}</td><td>${t.rate ? amount(t.vat) : ''}</td></tr></tbody></table>
<p>Всего наименований ${t.rows.length}, на сумму ${amount(t.total)} ₸.</p>
<p><b>Всего к оплате: ${amountInWords(t.total)}</b></p>
${has(d.payUntil) ? `<p>Оплатить до ${longDate(d.payUntil)}</p>` : ''}
${has(d.note) ? `<p class="d-pre">${esc(d.note)}</p>` : ''}
<p class="d-sign">Исполнитель ______________________ / ${text(s.signer, '______________________')} /</p>`;
}

// ─── Акт выполненных работ, форма Р-1 ───
export function actHtml(d) {
  const t = totals(d.items, d.vat);
  const side = (title, role, p, extra) => `<td><p><b>${title}</b> ${text(p.position, '______________')} / ______________ / ${text(p.signer, '__________________')}</p><p class="d-hint">${role}: должность, подпись, расшифровка подписи</p>${extra}<p>М.П.</p></td>`;
  return `
<p class="d-form">Приложение 50<br>к приказу Министра финансов Республики Казахстан<br>от 20 декабря 2012 года № 562<br><b>Форма Р-1</b></p>
<table class="d-parties"><tbody>
<tr><td>Заказчик</td><td>${[`<b>${text(d.buyer.name, LONG)}</b>`, has(d.buyer.address) && esc(d.buyer.address), has(d.buyer.phone) && esc(d.buyer.phone)].filter(Boolean).join(', ')}<small>полное наименование, адрес, данные о средствах связи</small></td><td>ИИН/БИН<br><b>${text(d.buyer.id)}</b></td></tr>
<tr><td>Исполнитель</td><td>${[`<b>${text(d.seller.name, LONG)}</b>`, has(d.seller.address) && esc(d.seller.address), has(d.seller.phone) && esc(d.seller.phone)].filter(Boolean).join(', ')}<small>полное наименование, адрес, данные о средствах связи</small></td><td>ИИН/БИН<br><b>${text(d.seller.id)}</b></td></tr>
</tbody></table>
<p>Договор (контракт) ${contractRef(d) || 'без договора'}</p>
<table class="d-grid d-number"><tbody><tr><td>Номер документа</td><td>Дата составления</td></tr><tr><td><b>${text(d.number, '___')}</b></td><td><b>${longDate(d.date)}</b></td></tr></tbody></table>
<h1>Акт выполненных работ (оказанных услуг)</h1>
<table class="d-grid d-items d-act"><thead>
<tr><th rowspan="2">Номер по порядку</th><th rowspan="2">Наименование работ (услуг) (в разрезе их подвидов в соответствии с технической спецификацией, заданием, графиком выполнения работ (услуг) при их наличии)</th><th rowspan="2">Дата выполнения работ (оказания услуг)</th><th rowspan="2">Сведения об отчёте о научных исследованиях, маркетинговых, консультационных и прочих услугах (дата, номер, количество страниц) (при их наличии)</th><th rowspan="2">Единица измерения</th><th colspan="3">Выполнено работ (оказано услуг)</th></tr>
<tr><th>количество</th><th>цена за единицу</th><th>стоимость</th></tr>
<tr>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
${(t.rows.length ? t.rows : [{ name: '', qty: 0, price: 0, sum: 0 }]).map((r, i) => `<tr><td class="c">${i + 1}</td><td>${text(r.name)}</td><td class="c">${text(r.dates, '')}</td><td>${i === 0 ? text(d.report, '') : ''}</td><td class="c">${text(r.unit, '')}</td><td class="r">${quantity(r.qty)}</td><td class="r">${amount(r.price)}</td><td class="r">${amount(r.sum)}</td></tr>`).join('')}
<tr><td colspan="5" class="r"><b>Итого</b></td><td class="r">${quantity(t.qty)}</td><td class="c">х</td><td class="r"><b>${amount(t.total)}</b></td></tr>
<tr><td colspan="7" class="r">${vatLine(t)}</td><td class="r">${t.rate ? amount(t.vat) : '—'}</td></tr>
</tbody></table>
<p>Сумма прописью: ${amountInWords(t.total)}</p>
<p>Сведения об использовании запасов, полученных от заказчика: ${text(d.stock, 'нет')}<small>наименование, количество, стоимость</small></p>
<p>Приложение: ${text(d.attachment, 'нет')}<small>перечень документации, в том числе отчёты об услугах (обязательны при их наличии), количество страниц</small></p>
<table class="d-sides"><tbody><tr>${side('Сдал (Исполнитель)', 'исполнитель', d.seller, '')}${side('Принял (Заказчик)', 'заказчик', d.buyer, `<p>Дата подписания (принятия) работ (услуг): ${longDate(d.acceptDate)}</p>`)}</tr></tbody></table>`;
}

// ─── Договор возмездного оказания услуг (ст. 683–687 ГК) ───
export function contractHtml(d) {
  const t = totals(d.items, d.seller.kind === 'ip' ? d.vat : '');
  const { seller: s, buyer: b } = d;
  const person = s.kind === 'person';
  const advance = Math.min(100, number(d.advance));
  const days = (v, fallback) => Math.floor(number(v)) || fallback;
  const penalty = number(d.penalty);
  const customer = `${text(b.name, LONG)}, ${idLabel(b)} ${text(b.id)}${b.kind === 'too' ? ` (представитель — ${text(b.signer, LONG)}, основание полномочий — ${text(b.basis, 'устав')})` : ''}, далее «Заказчик»`;
  const performer = `${text(s.name, LONG)}, ИИН ${text(s.id)}, далее «Исполнитель»`;
  const payDays = days(d.payDays, 5);
  const sections = [
    ['Предмет договора', [
      'Исполнитель по заданию Заказчика оказывает услуги из таблицы ниже, а Заказчик принимает их и оплачивает.',
      `Срок оказания услуг: с ${longDate(d.start)} по ${longDate(d.end)}`,
      has(d.result) ? `Результат услуг: ${esc(d.result)}` : '',
      'Исполнитель сам выбирает порядок, время и место работы, пользуется своими средствами и не подчиняется трудовому распорядку Заказчика. Стороны не вступают в трудовые отношения.',
      d.helpers ? 'Исполнитель вправе привлекать третьих лиц и отвечает за их действия перед Заказчиком как за свои.' : 'Исполнитель оказывает услуги лично.',
    ]],
    ['Цена и оплата', [
      `Цена договора: ${amount(t.total)} ₸ (${amountInWords(t.total)}).${person ? '' : t.rate ? ` В том числе НДС ${t.rate}%: ${amount(t.vat)} ₸.` : ' НДС не предусмотрен.'}`,
      advance >= 100 ? `Заказчик перечисляет всю сумму авансом в течение ${payDays} рабочих дней после подписания договора.`
        : advance ? `Заказчик перечисляет аванс ${quantity(advance)}% от цены в течение ${payDays} рабочих дней после подписания договора. Остаток — в течение ${payDays} рабочих дней после подписания акта.`
          : `Заказчик оплачивает услуги в течение ${payDays} рабочих дней после подписания акта.`,
      person ? 'Цена включает налоги и социальные платежи Исполнителя. Заказчик как налоговый агент удерживает из неё индивидуальный подоходный налог, обязательные пенсионные взносы, социальные отчисления и взносы на медицинское страхование, если закон не освобождает Исполнителя от них, и выплачивает остаток.'
        : 'Исполнитель сам платит свои налоги и социальные платежи. Заказчик их не удерживает.',
      person ? 'Налоговые вычеты Заказчик применяет по письменному заявлению Исполнителя.' : '',
    ]],
    ['Сдача и приёмка', [
      'Исполнитель передаёт Заказчику акт выполненных работ (оказанных услуг) по форме Р-1.',
      `Заказчик в течение ${days(d.acceptDays, 5)} рабочих дней подписывает акт или письменно сообщает о недостатках. Если он не сделал ни того, ни другого, услуги считаются принятыми.`,
      'Недостатки Исполнитель устраняет за свой счёт в разумный срок, согласованный Сторонами.',
    ]],
    ['Обязанности Сторон', [
      'Исполнитель оказывает услуги качественно и в срок и сразу сообщает Заказчику обо всём, что может этому помешать.',
      'Заказчик вовремя передаёт сведения и материалы, без которых услуги нельзя оказать.',
      'Стороны не раскрывают третьим лицам сведения, полученные по договору, кроме случаев, когда этого требует закон.',
    ]],
    ['Ответственность', [
      penalty ? `За просрочку услуг или оплаты виновная Сторона платит по требованию другой Стороны неустойку ${quantity(penalty)}% от просроченной суммы или стоимости неоказанных услуг за каждый день, но не более 10% от цены договора.` : 'За нарушение договора Стороны отвечают по законодательству Республики Казахстан.',
      'Стороны не отвечают за нарушение, вызванное непреодолимой силой, если сразу сообщили о ней другой Стороне.',
    ]],
    ['Срок и расторжение', [
      'Договор действует с даты подписания до полного исполнения обязательств.',
      'Заказчик вправе отказаться от договора, если оплатит уже оказанные услуги и фактические расходы Исполнителя.',
      'Исполнитель вправе отказаться от договора, если полностью возместит Заказчику убытки от расторжения. Возмещать их не нужно, если договор расторгнут по вине Заказчика.',
    ]],
    ['Прочие условия', [
      ...String(d.extra ?? '').split('\n').filter(has).map((line) => esc(line.trim())),
      'Споры Стороны решают переговорами, а если не договорились — в суде по законодательству Республики Казахстан.',
      'Изменения действительны, если оформлены письменно и подписаны обеими Сторонами.',
      'Договор составлен в двух экземплярах, по одному для каждой Стороны.',
    ]],
  ];
  const table = `<table class="d-grid d-items"><thead><tr><th>№</th><th>Услуга</th><th>Кол-во</th><th>Ед.</th><th>Цена, ₸</th><th>Сумма, ₸</th></tr></thead><tbody>${t.rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${text(r.name)}</td><td class="r">${quantity(r.qty)}</td><td class="c">${text(r.unit, '')}</td><td class="r">${amount(r.price)}</td><td class="r">${amount(r.sum)}</td></tr>`).join('') || '<tr><td class="c">1</td><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>'}</tbody></table>`;
  const side = (title, p) => `<td><p><b>${title}</b></p><p>${text(p.name, LONG)}</p><p>${idLabel(p)} ${text(p.id)}</p><p>Адрес: ${text(p.address, LONG)}</p>${has(p.phone) ? `<p>Тел.: ${esc(p.phone)}</p>` : ''}<p>ИИК ${text(p.iban)}</p><p>Банк ${text(p.bank)}, БИК ${text(p.bik)}</p><p class="d-sign">______________ / ${text(p.signer || (p.kind === 'too' ? '' : p.name), '______________')} /</p></td>`;
  return `
<h1>Договор возмездного оказания услуг № ${text(d.number, '___')}</h1>
<table class="d-place"><tbody><tr><td>г. ${text(d.city)}</td><td>${longDate(d.date)}</td></tr></tbody></table>
<p>${customer}, и ${performer}, вместе «Стороны», заключили договор о нижеследующем.</p>
${sections.map(([title, clauses], i) => `<h2>${i + 1}. ${title}</h2>${clauses.filter(Boolean).map((c, j) => `<p>${i + 1}.${j + 1}. ${c}</p>`).join('')}${i === 0 ? table : ''}`).join('')}
<h2>${sections.length + 1}. Реквизиты и подписи</h2>
<table class="d-sides"><tbody><tr>${side('Заказчик', b)}${side('Исполнитель', s)}</tr></tbody></table>`;
}

export const RENDER = { invoice: invoiceHtml, act: actHtml, contract: contractHtml };

// Подсказки под формой: что не заполнено и где похоже на опечатку.
export function checkDocument(type, d) {
  const out = [];
  const seller = type === 'invoice' ? 'поставщика' : 'исполнителя';
  const buyer = type === 'invoice' ? 'покупателя' : 'заказчика';
  const missing = [
    !has(d.seller.name) && `название ${seller}`, !has(d.seller.id) && `ИИН или БИН ${seller}`,
    !has(d.buyer.name) && `название ${buyer}`, !has(d.buyer.id) && `ИИН или БИН ${buyer}`,
    type === 'invoice' && !has(d.seller.iban) && 'номер счёта', !totals(d.items).total && 'услуги с ценой',
    type === 'contract' && !(d.start && d.end) && 'срок услуг',
  ].filter(Boolean);
  if (missing.length) out.push(`Не заполнено: ${missing.join(', ')}.`);
  for (const [who, p] of [[seller, d.seller], [buyer, d.buyer]]) {
    if (has(p.id) && !isTaxId(p.id)) out.push(`Проверьте ИИН или БИН ${who}: похоже на опечатку.`);
    if (type !== 'act' && has(p.iban) && !isIban(p.iban)) out.push(`Проверьте номер счёта ${who}: должно быть 20 знаков, начинается с KZ.`);
  }
  if (type === 'contract' && d.start && d.end && d.end < d.start) out.push('Срок услуг заканчивается раньше, чем начинается.');
  if (type === 'act' && d.contractDate && d.date && d.date < d.contractDate) out.push('Акт составлен раньше договора.');
  if (type === 'invoice' && d.payUntil && d.date && d.payUntil < d.date) out.push('Срок оплаты раньше даты счёта.');
  return out;
}
