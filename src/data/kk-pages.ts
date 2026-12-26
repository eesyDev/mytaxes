// Казахская версия. Пока kkReady = false, страницы /kk/ закрыты от поиска,
// а с русских страниц на них нет ссылок. Включать после вычитки носителем языка;
// тогда же добавить адреса /kk/ в public/sitemap.xml и выполнить npm run og.
export type Lang = 'ru' | 'kk'
export const kkReady = false

// Пары страниц: русская → казахская.
const pairs: Array<[string, string]> = [
  ['/', '/kk/'],
  ['/calculators/salary-too-our/', '/kk/calculators/zhalaqy/'],
  ['/calculators/ip/', '/kk/calculators/zhk-salyghy/'],
  ['/mrp-mzp/', '/kk/aek-etzh/'],
  ['/blog/oklad-ot-summy-na-ruki/', '/kk/zhalaqy-kestesi/'],
]

export function translations(pathname: string) {
  const path = pathname.replace(/\/*$/, '/')
  const pair = pairs.find((p) => p.includes(path))
  return pair ? { ru: pair[0], kk: pair[1] } : undefined
}

export const kkCalculators = [
  { key: 'salary', tab: 'Жалақы', title: 'Қолға тиетін жалақы', text: 'Окладтан қолға қанша тиеді немесе керек сома үшін қандай оклад қажет.', href: '/kk/calculators/zhalaqy' },
  { key: 'ip', tab: 'ЖК салығы', title: 'ЖК салықтары', text: 'Оңайлатылған декларация немесе жалпы режим, өзі және қызметкерлер үшін төлемдер.', href: '/kk/calculators/zhk-salyghy' },
]
