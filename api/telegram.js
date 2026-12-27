// Сюда Telegram присылает сообщения боту.
import { handleUpdate } from '../src/lib/telegram-bot.js';
import { isConfigured, isFromTelegram, store, tg } from '../src/lib/bot-runtime.js';

export async function POST(request) {
  if (!isConfigured()) return new Response('Bot is not configured', { status: 503 });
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
