// Картинки для ссылок в мессенджерах: public/og/<путь>.png с заголовком страницы.
// Запуск после npm run build: npm run og. Нужен установленный Chrome (или CHROME_PATH).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const font = (name) => `data:font/woff2;base64,${readFileSync(`public/fonts/source-serif-4/${name}.woff2`, 'base64')}`
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')

const pages = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/www\.mytaxes\.kz(\/(?:blog|calculators|dokumenty|nalogovyy-kalendar|proizvodstvennyy-kalendar|mrp-mzp|kk)\/[^<]*)<\/loc>/g)].map(([, path]) => {
  const h1 = readFileSync(`dist${path}index.html`, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)
  if (!h1) throw new Error(`Нет h1: ${path}`)
  return { path, title: decode(h1[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(), label: path.startsWith('/kk') ? 'Қазақша' : path.startsWith('/blog') ? 'Статья' : path.startsWith('/nalogovyy') ? 'Сроки для ИП, ТОО и физлиц' : path.startsWith('/proizvodstvennyy') ? 'Рабочие дни, часы и праздники' : path.startsWith('/dokumenty') ? 'Заполнить и сохранить PDF' : path.startsWith('/mrp-mzp') ? 'МРП, МЗП, взносы и лимиты' : 'Калькулятор' }
})

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:S;font-weight:700;src:url(${font('source-serif-4-cyrillic-700')});unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:S;font-weight:700;src:url(${font('source-serif-4-latin-700')});unicode-range:U+0000-00FF,U+2000-206F}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#F5F7FA;border-top:16px solid #1D5B79;padding:64px 88px;display:flex;flex-direction:column;font-family:Helvetica,Arial,sans-serif;color:#17202A}
#b{font-size:36px;font-weight:700;color:#1D5B79}#t{margin:auto 0;font-family:S,Georgia,serif;font-weight:700;line-height:1.16;text-wrap:balance}#l{font-size:30px;color:#5A6675}</style>
<p id=b>MyTaxes.kz</p><h1 id=t></h1><p id=l></p>`

const profile = mkdtempSync(join(tmpdir(), 'og-'))
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
try {
  const port = await new Promise((resolve, reject) => {
    chrome.on('error', reject)
    chrome.stderr.on('data', (d) => { const m = String(d).match(/127\.0\.0\.1:(\d+)/); if (m) resolve(m[1]) })
    setTimeout(() => reject(new Error('Chrome не запустился')), 20000).unref()
  })
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve) => { ws.onopen = resolve })
  let id = 0
  const pending = new Map()
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); pending.get(m.id)?.(m); pending.delete(m.id) }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, (m) => (m.error || m.result?.exceptionDetails ? reject(new Error(JSON.stringify(m.error ?? m.result.exceptionDetails))) : resolve(m.result)))
    ws.send(JSON.stringify({ id, method, params }))
  })
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
  await send('Runtime.evaluate', { expression: `document.open();document.write(${JSON.stringify(html)});document.close();Promise.all([document.fonts.load('700 60px S','Я'),document.fonts.load('700 60px S','A1')])`, awaitPromise: true })
  for (const { path, title, label } of pages) {
    await send('Runtime.evaluate', { expression: `(async()=>{const t=document.getElementById('t');t.textContent=${JSON.stringify(title)};t.style.fontFamily=${JSON.stringify(path.startsWith('/kk') ? 'Georgia,serif' : '')};document.getElementById('l').textContent=${JSON.stringify(label)};let s=76;do{t.style.fontSize=s+'px';s-=2}while(t.offsetHeight>350&&s>36);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})()`, awaitPromise: true })
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    const file = `public/og${path.replace(/\/$/, '')}.png`
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, await sharp(Buffer.from(data, 'base64')).png({ palette: true, colours: 64 }).toBuffer())
  }
  console.log(`Готово: ${pages.length}`)
  // Штатное закрытие: иначе Chrome дописывает профиль, пока мы его удаляем.
  const closed = new Promise((resolve) => chrome.on('exit', resolve))
  ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
  await closed
} finally {
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const closed = new Promise((resolve) => chrome.on('exit', resolve))
    chrome.kill()
    await closed
  }
  if (existsSync(profile)) rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
