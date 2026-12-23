// Из public/favicon.svg делает favicon.ico (16, 32, 48) и apple-touch-icon.png. Запуск: node scripts/favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const svg = readFileSync('public/favicon.svg', 'utf8')
const png = (source, size) => sharp(Buffer.from(source), { density: 72 * size / 32 }).resize(size, size).png().toBuffer()
const sizes = [16, 32, 48]
const images = await Promise.all(sizes.map((s) => png(svg, s)))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let offset = head.length
images.forEach((image, i) => {
  const at = 6 + 16 * i
  head[at] = head[at + 1] = sizes[i]
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(image.length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += image.length
})
writeFileSync('public/favicon.ico', Buffer.concat([head, ...images]))
// iOS сам скругляет углы, поэтому фон без скругления.
writeFileSync('public/apple-touch-icon.png', await png(svg.replace(' rx="7"', ''), 180))
