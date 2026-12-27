// Сеть и база для бота: Telegram Bot API и Redis. Ключи — только в переменных Vercel.
import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from 'redis';
import { COMMANDS } from './telegram-bot.js';

const USERS = 'bot:users';
// Vercel может добавить к имени приставку, например STORAGE_REDIS_URL.
const redisUrl = () => process.env[Object.keys(process.env).filter((k) => /(^|_)REDIS_URL$/.test(k) && process.env[k]).sort((a, b) => a.length - b.length)[0]];

// Пробел или перенос строки легко прихватить при копировании.
const botToken = () => (process.env.TELEGRAM_BOT_TOKEN ?? '').trim();

// Чего не хватает для запуска: только названия, без значений.
export const missingConfig = () => [!botToken() && 'token', !redisUrl() && 'database'].filter(Boolean);

export async function tg(method, body = {}) {
  let data;
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken()}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
    });
    data = await res.json();
  } catch {
    // Исходную ошибку не показываем: в ней может быть адрес с токеном.
    throw new Error(`${method}: нет связи с Telegram`);
  }
  if (data.ok) return data.result;
  // Повторное нажатие той же кнопки и устаревшее нажатие — не ошибки.
  if (data.error_code === 400 && /not modified|query is too old/.test(data.description)) return null;
  throw Object.assign(new Error(`${method}: ${data.description}`), { code: data.error_code, retryAfter: data.parameters?.retry_after });
}

// Одно соединение на экземпляр функции. Если оно зависло после простоя, закрываем и в следующий раз открываем заново.
let client;
function connect() {
  // RESP 2: ответ HGETALL приходит плоским списком, как ждёт store.all().
  const created = createClient({ url: redisUrl(), RESP: 2, socket: { connectTimeout: 5000, reconnectStrategy: false } });
  // Текст ошибки не пишем: в нём может оказаться адрес базы.
  created.on('error', (err) => console.error('redis', err.code ?? err.name));
  return { created, ready: created.connect() };
}
export function closeStore() {
  const old = client;
  client = undefined;
  if (old?.created.isOpen) old.created.destroy();
}
async function redis(...command) {
  if (!client || (client.opened && !client.created.isReady)) { closeStore(); client = connect(); }
  const current = client;
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { drop: true })), 8000); });
  try {
    return await Promise.race([timeout, (async () => {
      try { await current.ready; current.opened = true; } catch { throw Object.assign(new Error('no connection'), { drop: true }); }
      return current.created.sendCommand(command.map(String));
    })()]);
  } catch (err) {
    if (client === current && (err.drop || !current.created.isReady)) closeStore();
    throw new Error(`Redis ${command[0]}: ${err.message}`);
  } finally { clearTimeout(timer); }
}

export const store = {
  get: async (chat) => JSON.parse((await redis('HGET', USERS, chat)) ?? 'null'),
  set: (chat, user) => redis('HSET', USERS, chat, JSON.stringify(user)),
  remove: (chat) => redis('HDEL', USERS, chat),
  // HGETALL отдаёт плоский список: ключ, значение, ключ, значение.
  async all() {
    const flat = await redis('HGETALL', USERS);
    if (!Array.isArray(flat)) throw new Error('Redis HGETALL: неожиданный формат ответа');
    const users = {};
    for (let i = 0; i < flat.length; i += 2) users[flat[i]] = JSON.parse(flat[i + 1]);
    return users;
  },
  claim: async (day, chat) => (await redis('SET', `bot:sent:${day}:${chat}`, 1, 'NX', 'EX', 172800)) === 'OK',
  // Подключать бота по запросу можно не чаще раза в 30 секунд.
  claimSetup: async () => (await redis('SET', 'bot:setup', 1, 'NX', 'EX', 30)) === 'OK',
  markRun: () => redis('SET', 'bot:last-run', new Date().toISOString()),
  lastRun: () => redis('GET', 'bot:last-run'),
  release: (day, chat) => redis('DEL', `bot:sent:${day}:${chat}`),
};

// Секрет вебхука выводим из токена, чтобы не хранить вторую переменную.
export const webhookSecret = () => createHash('sha256').update(`webhook:${botToken()}`).digest('hex');
export function isFromTelegram(request) {
  const got = Buffer.from(request.headers.get('x-telegram-bot-api-secret-token') ?? '');
  const want = Buffer.from(webhookSecret());
  return got.length === want.length && timingSafeEqual(got, want);
}

// Повторный вызов безопасен: адрес всегда один. Слеш в конце обязателен, редиректов Telegram не понимает.
export async function connectBot() {
  await tg('setWebhook', { url: 'https://www.mytaxes.kz/api/telegram/', secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query', 'my_chat_member'] });
  await tg('setMyCommands', { commands: COMMANDS });
}
