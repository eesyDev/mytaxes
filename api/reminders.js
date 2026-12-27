// Утренняя рассылка. Запускает только расписание Vercel (vercel.json), адреса в интернете у функции нет.
import { handleSchedule } from '@vercel/schedules';
import { COMMANDS, runReminders } from '../src/lib/telegram-bot.js';
import { isConfigured, store, tg, webhookSecret } from '../src/lib/bot-runtime.js';

export const POST = handleSchedule(async () => {
  if (!isConfigured()) return console.log('Бот не настроен');
  if (process.env.VERCEL_ENV === 'production') {
    // Адрес бота подтверждаем каждый день: первый запуск его и подключает. Слеш в конце обязателен, редиректов Telegram не понимает.
    await tg('setWebhook', { url: 'https://www.mytaxes.kz/api/telegram/', secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query', 'my_chat_member'] });
    await tg('setMyCommands', { commands: COMMANDS });
  }
  console.log('Рассылка', JSON.stringify(await runReminders({ store, tg })));
});
