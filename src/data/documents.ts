// Список шаблонов документов: каталог, навигация и главная.
export const documents = [
  { type: 'invoice', title: 'Счёт на оплату', text: 'С банковскими реквизитами, суммой прописью и НДС, если он нужен.', href: '/dokumenty/schet-na-oplatu' },
  { type: 'act', title: 'Акт выполненных работ', text: 'По форме Р-1, со всеми обязательными графами.', href: '/dokumenty/akt-vypolnennyh-rabot' },
  { type: 'contract', title: 'Договор ГПХ', text: 'Договор услуг с физлицом или ИП, с условиями о налогах.', href: '/dokumenty/dogovor-gph' },
] as const
export type DocumentType = (typeof documents)[number]['type']
