// Темы для фильтра статей. Определяются по полю category («Раздел · Тема»).
export const topics = [
  { key: 'business', label: 'ИП и бизнес' },
  { key: 'salary', label: 'Зарплата' },
  { key: 'personal', label: 'Физлицам' },
  { key: 'invest', label: 'Крипта и инвестиции' },
  { key: 'reports', label: 'Отчётность и сроки' },
] as const

const bySubject: Record<string, string[]> = {
  'Крипта': ['invest'], 'Инвестиции': ['invest'],
  'Отчётность': ['reports', 'business'], 'Регистрация': ['reports', 'business'],
  'Декларирование': ['reports', 'personal'], 'Декларации': ['reports', 'personal'],
  'Задолженность': ['reports'], 'Уведомления': ['reports'],
  'Зарплата': ['salary'], 'Сотрудники': ['salary', 'business'], 'ИПН': ['salary', 'personal'], 'Вычеты': ['salary', 'personal'],
  'ИП': ['business'], 'Самозанятые': ['business', 'personal'], 'Блогеры': ['business', 'personal'],
}
const bySection: Record<string, string[]> = {
  'Зарплата': ['salary'], 'Работодателям': ['salary', 'business'],
  'ИП': ['business'], 'ИП и ТОО': ['business'], 'Бизнес': ['business'], 'Бизнесу': ['business'], 'Самозанятые': ['business', 'personal'],
  'Физлица': ['personal'], 'Личные финансы': ['personal'],
}
const bySlug: Record<string, string[]> = {
  '270-forma': ['reports', 'personal'],
  'poterya-raboty-vyplaty-2027': ['salary', 'personal'],
  'nalogi-chto-izmenitsya-2027': ['business', 'salary', 'personal'],
}

export function getTopics(slug: string, category: string): string[] {
  const [section, subject] = category.split(' · ')
  return bySlug[slug] ?? bySubject[subject] ?? bySection[section] ?? ['personal']
}
