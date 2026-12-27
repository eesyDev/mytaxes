// Сеть и база для бота: Telegram Bot API и Upstash Redis (REST). Ключи — только в переменных Vercel.
import { createHash, timingSafeEqual } from 'node:crypto';

const USERS = 'bot:users';
// Vercel может добавить к именам ключей базы свою приставку, например STORAGE_KV_REST_API_URL.
// URL и токен берём с одной приставкой, чтобы не смешать две базы.
function database() {
  for (const [url, token] of [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']]) {
    for (const key of Object.keys(process.env).filter((k) => k === url || k.endsWith(`_${url}`)).sort((a, b) => a.length - b.length)) {
      const pair = { url: process.env[key], token: process.env[key.slice(0, -url.length) + token] };
      if (pair.url && pair.token) return pair;
    }
  }
  return null;
}

// Чего не хватает для запуска: только названия, без значений.
export const missingConfig = () => [!process.env.TELEGRAM_BOT_TOKEN && 'token', !database() && 'database'].filter(Boolean);

export async function tg(method, body = {}) {
  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (data.ok) return data.result;
  // Повторное нажатие той же кнопки и устаревшее нажатие — не ошибки.
  if (data.error_code === 400 && /not modified|query is too old/.test(data.description)) return null;
  throw Object.assign(new Error(`${method}: ${data.description}`), { code: data.error_code, retryAfter: data.parameters?.retry_after });
}

async function redis(...command) {
  const db = database();
  const res = await fetch(db.url, {
    method: 'POST', headers: { authorization: `Bearer ${db.token}` },
    body: JSON.stringify(command.map(String)), signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (data.error || !res.ok) throw new Error(`Redis ${command[0]}: ${data.error ?? res.status}`);
  return data.result;
}

export const store = {
  get: async (chat) => JSON.parse((await redis('HGET', USERS, chat)) ?? 'null'),
  set: (chat, user) => redis('HSET', USERS, chat, JSON.stringify(user)),
  remove: (chat) => redis('HDEL', USERS, chat),
  // HGETALL отдаёт плоский список: ключ, значение, ключ, значение.
  async all() {
    const flat = await redis('HGETALL', USERS);
    const users = {};
    for (let i = 0; i < flat.length; i += 2) users[flat[i]] = JSON.parse(flat[i + 1]);
    return users;
  },
  claim: async (day, chat) => (await redis('SET', `bot:sent:${day}:${chat}`, 1, 'NX', 'EX', 172800)) === 'OK',
  release: (day, chat) => redis('DEL', `bot:sent:${day}:${chat}`),
};

// Секрет вебхука выводим из токена, чтобы не хранить вторую переменную.
export const webhookSecret = () => createHash('sha256').update(`webhook:${process.env.TELEGRAM_BOT_TOKEN}`).digest('hex');
export function isFromTelegram(request) {
  const got = Buffer.from(request.headers.get('x-telegram-bot-api-secret-token') ?? '');
  const want = Buffer.from(webhookSecret());
  return got.length === want.length && timingSafeEqual(got, want);
}
