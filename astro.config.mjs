// @ts-check
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// Канонические адреса оканчиваются слешем. Дописываем его во внутренние ссылки,
// чтобы переходы не шли через редирект и поисковик не видел два адреса одной страницы.
const trailingSlashLinks = {
  name: 'trailing-slash-links',
  hooks: {
    /** @param {{ dir: URL }} options */
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html'));
      await Promise.all(files.map(async (file) => {
        const path = join(root, file);
        const html = await readFile(path, 'utf8');
        await writeFile(path, html.replace(/(<a\b[^>]*?\shref=")(\/[^"?#.]*[^"?#./])(?=["?#])/g, '$1$2/'));
      }));
    },
  },
};

// Редиректы со старых адресов — в vercel.json.
// https://astro.build/config
export default defineConfig({
  integrations: [trailingSlashLinks],
  vite: {
    plugins: [tailwindcss()]
  }
});
