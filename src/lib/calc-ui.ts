// Общие помощники интерфейса калькуляторов.
import { defaultYear } from '../data/tax-years.js'

export type Year = 2026 | 2027
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const num = (id: string) => parseFloat(el<HTMLInputElement>(id).value) || 0
export const val = (id: string) => el<HTMLInputElement | HTMLSelectElement>(id).value
export const checked = (id: string) => el<HTMLInputElement>(id).checked
export const fmt = (n: number) => `${Math.round(Number.isFinite(n) ? n : 0).toLocaleString('ru-KZ')} ₸`

// Переключатель с кнопками [data-value]; возвращает функцию чтения текущего значения.
export function segment(id: string, initial: string, onChange: () => void) {
  const buttons = Array.from(el(id).querySelectorAll<HTMLButtonElement>('[data-value]'))
  let current = initial
  const paint = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === current)))
  buttons.forEach((b) => b.addEventListener('click', () => { current = b.dataset.value!; paint(); onChange() }))
  paint()
  return () => current
}

export function yearSwitch(onChange: () => void, preset?: string | null) {
  const read = segment('year-switch', preset === '2026' || preset === '2027' ? preset : String(defaultYear()), onChange)
  return () => Number(read()) as Year
}

export type Row = [label: string, value: string, strong?: boolean]
export function showResult(main: { label: string; value: string }, rows: Row[], note = '') {
  el('out-label').textContent = main.label
  el('out-main').textContent = main.value
  el('out-rows').replaceChildren(...rows.map(([label, value, strong]) => {
    const row = document.createElement('div')
    row.className = strong ? 'calc-row calc-row-strong' : 'calc-row'
    const dt = document.createElement('dt')
    const dd = document.createElement('dd')
    dt.textContent = label
    dd.textContent = value
    row.append(dt, dd)
    return row
  }))
  el('out-note').textContent = note
  el('out-note').hidden = !note
}

export function onInput(run: () => void) {
  el('calc-form').addEventListener('input', run)
  el('calc-form').addEventListener('change', run)
}
