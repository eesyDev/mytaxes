// Логика Telegram-бота с напоминаниями. Не знает о сети и базе: store и tg передают снаружи,
// поэтому всё проверяется в telegram-bot.test.js. Сроки — из налогового календаря сайта.
import { PROFILES, OPTIONS, filterDeadlines, daysBetween } from './tax-calendar.js';
import { addDays } from './workdays.js';

const SITE = 'https://www.mytaxes.kz';
export const REMIND_DAYS = [3, 0];
export const COMMANDS = [
  { command: 'next', description: 'Ближайшие сроки' },
  { command: 'settings', description: 'Изменить, кто вы' },
  { command: 'stop', description: 'Отключить напоминания' },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const link = (path) => `${SITE}${path.replace(/\/?$/, '/')}?utm_source=telegram`;
const date = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const todayInKz = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Almaty' });
const optionsFor = (who) => OPTIONS.filter((o) => o.who.includes(who));

function left(today, d) {
  const n = daysBetween(today, d);
  if (n === 0) return 'сегодня';
  if (n === 1) return 'завтра';
  const form = new Intl.PluralRules('ru').select(n);
  return `через ${n} ${form === 'one' ? 'день' : form === 'few' ? 'дня' : 'дней'}`;
}
function describe(d) {
  const action = { report: 'Сдать', pay: 'Заплатить', both: 'Сдать и заплатить' }[d.type];
  const title = d.href ? `<a href="${link(d.href)}">${esc(d.title)}</a>` : esc(d.title);
  return `• ${action}: ${title}${d.text ? `\n${esc(d.text)}` : ''}`;
}

// Выбор из ссылки t.me/бот?start=ip-simpl_workers_import. Чужие значения отбрасываем.
export function parseStart(payload = '') {
  const [who, ...keys] = payload.split('_');
  if (!PROFILES.some((p) => p.key === who)) return null;
  return { who, options: optionsFor(who).map((o) => o.key).filter((k) => keys.includes(k)) };
}

const whoKeyboard = () => {
  const rows = [];
  for (let i = 0; i < PROFILES.length; i += 2) rows.push(PROFILES.slice(i, i + 2).map((p) => ({ text: p.label, callback_data: `who:${p.key}` })));
  return { inline_keyboard: rows };
};
const optionsKeyboard = (user) => ({
  inline_keyboard: [
    ...optionsFor(user.who).map((o) => [{ text: `${user.options.includes(o.key) ? '✅' : '⬜️'} ${o.label}`, callback_data: `opt:${o.key}` }]),
    [{ text: 'Готово', callback_data: 'done' }],
  ],
});

const ASK_WHO = 'Я напоминаю о налоговых сроках в Казахстане: за три дня и в день срока.\n\nКто вы?';
const ASK_OPTIONS = 'Отметьте, что про вас. Если ничего не подходит, нажмите «Готово».';

export function nextText(user, today) {
  const label = PROFILES.find((p) => p.key === user.who).label;
  const future = filterDeadlines(user.who, user.options).filter((d) => d.date >= today);
  const days = [...new Set(future.map((d) => d.date))].slice(0, 3);
  const head = `<b>Ближайшие сроки: ${esc(label)}</b>`;
  if (!days.length) return `${head}\n\nВ календаре больше нет сроков на этот год.`;
  return [head, ...days.map((day) => `<b>${date(day)}, ${left(today, day)}</b>\n${future.filter((d) => d.date === day).map(describe).join('\n')}`)].join('\n\n');
}
const doneText = (user, today) => `Готово, напоминания включены: за три дня и в день срока, утром.\n\n${nextText(user, today)}\n\nИзменить: /settings. Отключить: /stop.`;

export function reminderText(user, today) {
  const mine = filterDeadlines(user.who, user.options);
  const parts = REMIND_DAYS.map((n) => {
    const day = addDays(today, n);
    const items = mine.filter((d) => d.date === day);
    return items.length ? `<b>${n === 0 ? 'Сегодня последний день' : `${date(day)}, ${left(today, day)}`}</b>\n${items.map(describe).join('\n')}` : '';
  }).filter(Boolean).reverse();
  return parts.length ? `${parts.join('\n\n')}\n\nУже сделали? Тогда ничего не нужно. Все сроки: /next` : '';
}

export async function handleUpdate(update, { store, tg, today = todayInKz() }) {
  const member = update.my_chat_member;
  if (member) {
    if (member.chat.type === 'private' && member.new_chat_member.status === 'kicked') await store.remove(member.chat.id);
    return;
  }
  const query = update.callback_query;
  const message = query?.message ?? update.message;
  if (!message || message.chat.type !== 'private') return;
  const chat = message.chat.id;
  const send = (text, extra = {}) => tg('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...extra });
  const edit = (text, extra = {}) => tg('editMessageText', { chat_id: chat, message_id: message.message_id, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...extra });

  if (query) {
    await tg('answerCallbackQuery', { callback_query_id: query.id });
    const [kind, value] = (query.data ?? '').split(':');
    if (kind === 'who' && PROFILES.some((p) => p.key === value)) {
      const user = { who: value, options: [] };
      await store.set(chat, user);
      return optionsFor(value).length ? edit(ASK_OPTIONS, { reply_markup: optionsKeyboard(user) }) : edit(doneText(user, today));
    }
    const user = await store.get(chat);
    if (!user) return edit(ASK_WHO, { reply_markup: whoKeyboard() });
    if (kind === 'opt' && optionsFor(user.who).some((o) => o.key === value)) {
      user.options = user.options.includes(value) ? user.options.filter((k) => k !== value) : [...user.options, value];
      await store.set(chat, user);
      return edit(ASK_OPTIONS, { reply_markup: optionsKeyboard(user) });
    }
    if (kind === 'done') return edit(doneText(user, today));
    return;
  }

  const [command, payload] = (message.text ?? '').trim().split(/\s+/);
  if (command === '/start') {
    const user = parseStart(payload);
    if (user) {
      await store.set(chat, user);
      return send(doneText(user, today));
    }
    return send(ASK_WHO, { reply_markup: whoKeyboard() });
  }
  if (command === '/settings') return send('Кто вы?', { reply_markup: whoKeyboard() });
  if (command === '/stop') {
    await store.remove(chat);
    return send('Напоминания отключены, ваш выбор удалён. Включить снова: /start');
  }
  if (command === '/next') {
    const user = await store.get(chat);
    return user ? send(nextText(user, today)) : send(ASK_WHO, { reply_markup: whoKeyboard() });
  }
  return send(`На вопросы я не отвечаю, только напоминаю о сроках.\n\n/next — ближайшие сроки\n/settings — изменить, кто вы\n/stop — отключить\n\nПосчитать налоги можно <a href="${link('/calculators')}">на сайте</a>.`);
}

// Утренняя рассылка. Повторный запуск в тот же день никому не напишет второй раз.
export async function runReminders({ store, tg, today = todayInKz(), wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const result = { sent: 0, removed: 0, failed: 0 };
  const queue = Object.entries(await store.all())
    .map(([chat, user]) => ({ chat, text: PROFILES.some((p) => p.key === user.who) ? reminderText(user, today) : '' }))
    .filter((m) => m.text);
  async function deliver({ chat, text }) {
    if (!(await store.claim(today, chat))) return;
    const body = { chat_id: Number(chat), text, parse_mode: 'HTML', link_preview_options: { is_disabled: true } };
    try {
      try {
        await tg('sendMessage', body);
      } catch (err) {
        if (err.code !== 429) throw err;
        await wait((err.retryAfter ?? 1) * 1000);
        await tg('sendMessage', body);
      }
      result.sent++;
    } catch (err) {
      if (err.code === 403) { await store.remove(chat); result.removed++; return; }
      await store.release(today, chat);
      result.failed++;
    }
  }
  // Telegram принимает до 30 сообщений в секунду, берём с запасом.
  for (let i = 0; i < queue.length; i += 20) {
    if (i) await wait(1000);
    await Promise.all(queue.slice(i, i + 20).map(deliver));
  }
  return result;
}
