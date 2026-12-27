// Утренняя рассылка. Запускает только расписание Vercel (vercel.json), адреса в интернете у функции нет.
import { handleSchedule } from '@vercel/schedules';
import { runReminders } from '../src/lib/telegram-bot.js';
import { connectBot, missingConfig, store, tg } from '../src/lib/bot-runtime.js';

export const POST = handleSchedule(async () => {
  const missing = missingConfig();
  if (missing.length) return console.log('Бот не настроен:', missing.join(', '));
  // Подключение подтверждаем каждый день, на случай если его сбросили.
  if (process.env.VERCEL_ENV === 'production') await connectBot();
  console.log('Рассылка', JSON.stringify(await runReminders({ store, tg })));
  await store.markRun();
});
