// Сюда Telegram присылает сообщения боту.
import { handleUpdate } from '../src/lib/telegram-bot.js';
import { connectBot, isFromTelegram, missingConfig, store, tg } from '../src/lib/bot-runtime.js';

// Подключение и проверка бота: открыть /api/telegram/. Ни токена, ни данных людей в ответе нет.
export async function GET() {
  const reply = (status, ...lines) => new Response(lines.join('\n'), { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  const missing = missingConfig();
  if (missing.length) return reply(503, `Не хватает: ${missing.join(', ')}`);
  let run;
  try {
    if (!(await store.claimSetup())) return reply(429, 'Проверка была только что, повторите через 30 секунд');
    run = await store.lastRun();
  } catch (err) { return reply(500, `База: ${err.message}`); }
  if (process.env.VERCEL_ENV !== 'production') return reply(200, 'База: ок');
  try {
    await connectBot();
    const info = await tg('getWebhookInfo');
    return reply(200, 'База: ок', 'Telegram: подключён', `Последняя ошибка: ${info.last_error_message ?? 'нет'}`, `Последняя рассылка: ${run ?? 'ещё не было'}`);
  } catch (err) { return reply(500, 'База: ок', `Telegram: ${err.message}`); }
}

export async function POST(request) {
  const missing = missingConfig();
  if (missing.length) return new Response(`Bot is not configured: ${missing.join(', ')}`, { status: 503 });
  if (!isFromTelegram(request)) return new Response('Forbidden', { status: 403 });
  let update;
  try { update = await request.json(); } catch { return new Response('Bad request', { status: 400 }); }
  try {
    await handleUpdate(update, { store, tg });
  } catch (err) {
    console.error('telegram', err.message);
    // Пользователь заблокировал бота или сообщение не принято: повтор не поможет. Остальное Telegram пришлёт снова.
    if (![400, 403].includes(err.code)) return new Response('Retry', { status: 500 });
  }
  return new Response('ok');
}
