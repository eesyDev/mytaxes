import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { handleUpdate, runReminders, parseStart, reminderText, nextText, todayInKz } from './telegram-bot.js';
import { DEADLINES, OPTIONS, PROFILES, filterDeadlines } from './tax-calendar.js';
import { isFromTelegram, webhookSecret, missingConfig, closeStore, store as redisStore } from './bot-runtime.js';

const ALL = OPTIONS.map((o) => o.key);
function setup(users = {}, fail = {}) {
  const data = new Map(Object.entries(users));
  const claims = new Set();
  const calls = [];
  const store = {
    get: async (c) => structuredClone(data.get(String(c)) ?? null),
    set: async (c, u) => { data.set(String(c), structuredClone(u)); },
    remove: async (c) => { data.delete(String(c)); },
    all: async () => Object.fromEntries(data),
    claim: async (d, c) => !claims.has(d + c) && Boolean(claims.add(d + c)),
    release: async (d, c) => { claims.delete(d + c); },
  };
  const tg = async (method, body) => {
    calls.push({ method, ...body });
    const errors = fail[body.chat_id];
    if (method === 'sendMessage' && errors?.length) throw Object.assign(new Error('x'), errors.shift());
  };
  return { data, calls, deps: { store, tg, today: '2027-02-12', wait: async () => {} } };
}
const chat = { id: 7, type: 'private' };
const text = (t) => ({ message: { message_id: 1, chat, text: t } });
const tap = (d) => ({ callback_query: { id: 'q', data: d, message: { message_id: 5, chat } } });

const tests = {
  'Диалог: режим, отметки, готово': async () => {
    const { data, calls, deps } = setup();
    await handleUpdate(text('/start'), deps);
    assert.equal(calls.at(-1).reply_markup.inline_keyboard.flat().length, PROFILES.length);
    await handleUpdate(tap('who:ip-simpl'), deps);
    assert.deepEqual(calls.at(-1).reply_markup.inline_keyboard.flat().map((b) => b.callback_data), ['opt:workers', 'opt:import', 'done']);
    await handleUpdate(tap('opt:workers'), deps);
    assert.match(calls.at(-1).reply_markup.inline_keyboard[0][0].text, /^✅/);
    await handleUpdate(tap('opt:vat'), deps);
    assert.deepEqual(data.get('7'), { who: 'ip-simpl', options: ['workers'] });
    await handleUpdate(tap('done'), deps);
    assert.match(calls.at(-1).text, /напоминания включены[\s\S]*15 февраля, через 3 дня[\s\S]*910\.00/);
    await handleUpdate(tap('opt:workers'), deps);
    assert.deepEqual(data.get('7').options, []);
  },
  'Физлицу отметки не нужны, /stop удаляет выбор, блокировка тоже': async () => {
    const { data, calls, deps } = setup();
    await handleUpdate(tap('who:person'), deps);
    assert.match(calls.at(-1).text, /Транспортный налог/);
    await handleUpdate(text('/stop'), deps);
    assert.equal(data.size, 0);
    await handleUpdate(text('/next'), deps);
    assert.ok(calls.at(-1).reply_markup);
    await handleUpdate(text('/start too-our_vat'), deps);
    assert.equal(data.size, 1);
    await handleUpdate({ my_chat_member: { chat, new_chat_member: { status: 'kicked' } } }, deps);
    assert.equal(data.size, 0);
  },
  'Ссылка с сайта: лишнее отбрасывается': () => {
    assert.deepEqual(parseStart('ip-our_vat_advance_hack'), { who: 'ip-our', options: ['vat'] });
    for (const bad of [undefined, '', 'x', '__proto__']) assert.equal(parseStart(bad), null);
    for (const p of PROFILES) assert.ok(`${p.key}_${ALL.join('_')}`.length <= 64);
  },
  'Чужие данные: группы, стикеры, неизвестные кнопки, старая кнопка без записи': async () => {
    const { data, calls, deps } = setup();
    await handleUpdate({ message: { message_id: 1, chat: { id: -1, type: 'group' }, text: '/start' } }, deps);
    await handleUpdate({}, deps);
    assert.equal(calls.length, 0);
    await handleUpdate({ message: { message_id: 1, chat } }, deps);
    assert.match(calls.at(-1).text, /только напоминаю/);
    await handleUpdate(tap('who:hack'), deps);
    await handleUpdate(tap('opt:workers'), deps);
    assert.match(calls.at(-1).text, /Кто вы/);
    assert.equal(data.size, 0);
  },
  'Рассылка: за 3 дня и в день срока, без повторов': async () => {
    const { calls, deps } = setup({ 1: { who: 'ip-simpl', options: [] }, 2: { who: 'person', options: [] } });
    assert.deepEqual(await runReminders(deps), { sent: 1, removed: 0, failed: 0 });
    assert.match(calls[0].text, /15 февраля, через 3 дня/);
    assert.equal((await runReminders(deps)).sent, 0);
    assert.match(reminderText({ who: 'ip-simpl', options: [] }, '2027-02-15'), /Сегодня последний день/);
    assert.equal(reminderText({ who: 'ip-simpl', options: [] }, '2027-02-13'), '');
  },
  'Рассылка: 403 удаляет, 429 повторяет, сбой можно повторить': async () => {
    const u = { who: 'ip-simpl', options: [] };
    const { data, deps } = setup({ 1: u, 2: u, 3: u }, { 1: [{ code: 403 }], 2: [{ code: 429, retryAfter: 1 }], 3: [{ code: 500 }] });
    assert.deepEqual(await runReminders(deps), { sent: 1, removed: 1, failed: 1 });
    assert.equal(data.has('1'), false);
    assert.equal((await runReminders(deps)).sent, 1);
  },
  'Каждый срок напомнит ровно дважды, тексты укладываются в предел Telegram': () => {
    for (const p of PROFILES) {
      const user = { who: p.key, options: ALL };
      const seen = new Map();
      for (let t = Date.UTC(2026, 11, 20); t <= Date.UTC(2027, 11, 31); t += 864e5) {
        const day = new Date(t).toISOString().slice(0, 10);
        const msg = reminderText(user, day);
        assert.ok(msg.length < 4096 && nextText(user, day).length < 4096, `${p.key} ${day}`);
        const n = (msg.match(/^• /gm) ?? []).length;
        seen.set('n', (seen.get('n') ?? 0) + n);
      }
      assert.equal(seen.get('n'), filterDeadlines(p.key, ALL).length * 2);
    }
    assert.ok(DEADLINES.length);
  },
  'Дата по Казахстану и конец календаря': () => {
    assert.equal(todayInKz(new Date('2027-02-14T20:00:00Z')), '2027-02-15');
    assert.match(nextText({ who: 'person', options: [] }, '2027-12-31'), /больше нет сроков/);
  },
  'Вебхук: чужой секрет не проходит': () => {
    process.env.TELEGRAM_BOT_TOKEN = 'test';
    const req = (h) => new Request('https://x.kz', { headers: h });
    assert.equal(isFromTelegram(req({ 'x-telegram-bot-api-secret-token': webhookSecret() })), true);
    assert.equal(isFromTelegram(req({ 'x-telegram-bot-api-secret-token': 'a'.repeat(64) })), false);
    assert.equal(isFromTelegram(req({})), false);
  },
  'Настройка: чего не хватает, ключ базы с приставкой': () => {
    const saved = { ...process.env };
    try {
      for (const k of Object.keys(process.env)) if (/TELEGRAM_BOT_TOKEN|REDIS_URL/.test(k)) delete process.env[k];
      assert.deepEqual(missingConfig(), ['token', 'database']);
      process.env.TELEGRAM_BOT_TOKEN = 'test';
      assert.deepEqual(missingConfig(), ['database']);
      process.env.STORAGE_REDIS_URL = 'redis://x';
      assert.deepEqual(missingConfig(), []);
    } finally { process.env = saved; }
  },
  'База: команды и ответы Redis, обрыв связи, неверный адрес': async () => {
    const h = new Map(); const kv = new Map(); const sockets = new Set();
    const bulk = (v) => (v == null ? '$-1\r\n' : `$${Buffer.byteLength(v)}\r\n${v}\r\n`);
    const run = ([cmd, key, a, v]) => ({
      HELLO: () => { throw new Error('Нужен RESP 2: в RESP 3 HGETALL приходит в другом виде'); },
      HGET: () => bulk(h.get(a)), HSET: () => { h.set(a, v); return ':1\r\n'; }, HDEL: () => `:${Number(h.delete(a))}\r\n`,
      HGETALL: () => `*${h.size * 2}\r\n${[...h].flat().map(bulk).join('')}`,
      SET: () => { if (kv.has(key)) return bulk(null); kv.set(key, a); return '+OK\r\n'; }, DEL: () => `:${Number(kv.delete(key))}\r\n`,
    }[cmd]?.() ?? '+OK\r\n');
    const srv = createServer((sock) => {
      sockets.add(sock); sock.on('error', () => {});
      let buf = Buffer.alloc(0);
      sock.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        for (;;) {
          let at = 0;
          const line = () => { const e = buf.indexOf('\r\n', at); if (e < 0) return null; const t = buf.toString('utf8', at, e); at = e + 2; return t; };
          const head = line();
          if (!head) return;
          const args = [];
          for (let i = 0; i < Number(head.slice(1)); i++) {
            const size = line();
            if (!size || buf.length < at + Number(size.slice(1)) + 2) return;
            args.push(buf.toString('utf8', at, at + Number(size.slice(1)))); at += Number(size.slice(1)) + 2;
          }
          buf = buf.subarray(at);
          sock.write(run(args));
        }
      });
    }).listen(0, '127.0.0.1');
    await new Promise((r) => srv.on('listening', r));
    const logError = console.error;
    console.error = () => {};
    process.env.REDIS_URL = `redis://127.0.0.1:${srv.address().port}`;
    try {
      assert.equal(await redisStore.get(5), null);
      await redisStore.set(5, { who: 'person', options: [] });
      assert.deepEqual(await redisStore.all(), { 5: { who: 'person', options: [] } });
      assert.deepEqual([await redisStore.claim('d', 5), await redisStore.claim('d', 5)], [true, false]);
      await redisStore.release('d', 5);
      assert.equal(await redisStore.claim('d', 5), true);
      assert.equal(sockets.size, 1);
      for (const s of sockets) s.destroy();
      await new Promise((r) => setTimeout(r, 100));
      assert.deepEqual(await redisStore.get(5), { who: 'person', options: [] });
      assert.equal(sockets.size, 2);
      await redisStore.remove(5);
      assert.deepEqual(await redisStore.all(), {});
      closeStore();
      process.env.REDIS_URL = 'redis://127.0.0.1:1';
      await assert.rejects(redisStore.get(5), /no connection/);
    } finally { console.error = logError; closeStore(); srv.close(); for (const s of sockets) s.destroy(); }
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { await run(); console.log(`✅ ${name}`); } catch (err) { failed++; console.error(`❌ ${name}\n${err.message}`); }
}
console.log(`\nИтого: ${Object.keys(tests).length - failed} пройдено, ${failed} не пройдено`);
if (failed) process.exit(1);
