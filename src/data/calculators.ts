// Единый список калькуляторов: навигация, каталог, главная страница.
export interface CalculatorLink { key: string; tab: string; title: string; text: string; href: string; group: string }
export const calculators: CalculatorLink[] = [
  { key: 'too-our', tab: 'Зарплата ОУР', group: 'Зарплата', title: 'Зарплата ТОО на ОУР', text: 'На руки, все удержания и полная стоимость сотрудника.', href: '/calculators/salary-too-our' },
  { key: 'too-usn', tab: 'Зарплата упрощёнка', group: 'Зарплата', title: 'Зарплата на упрощёнке', text: 'То же для работодателей на упрощённой декларации, без социального налога.', href: '/calculators/salary-too-usn' },
  { key: 'reverse', tab: 'От суммы на руки', group: 'Зарплата', title: 'Оклад от суммы на руки', text: 'Сколько начислить, чтобы работник получил нужную сумму.', href: '/calculators/salary-reverse' },
  { key: 'ediny', tab: 'Единый платёж', group: 'Зарплата', title: 'Единый платёж с зарплаты', text: 'Ставка 25,8% в 2027 году: разбивка и сравнение с раздельной уплатой.', href: '/calculators/edinyy-platezh' },
  { key: 'vacation', tab: 'Отпускные', group: 'Зарплата', title: 'Отпускные и компенсация', text: 'Сумма на руки за отпуск или за неиспользованные дни при увольнении.', href: '/calculators/otpusknye' },
  { key: 'ip', tab: 'ИП', group: 'Бизнес', title: 'Налоги ИП', text: 'Упрощёнка или ОУР, платежи за себя и за работников.', href: '/calculators/ip' },
  { key: 'bank', tab: 'Банк для ИП', group: 'Бизнес', title: 'Банк для ИП: где дешевле', text: 'Абонплата и комиссии Kaspi Pay, Halyk, Freedom, Forte и BCC на ваших цифрах.', href: '/calculators/bank-dlya-ip' },
  { key: 'f910', tab: 'Форма 910', group: 'Бизнес', title: 'Форма 910.00 по строкам', text: 'Готовые суммы для отчёта на упрощёнке: налог и взносы за себя.', href: '/calculators/forma-910' },
  { key: 'self', tab: 'Самозанятый', group: 'Бизнес', title: 'Самозанятый или ИП', text: '4% с дохода, проверка лимита и сравнение с упрощёнкой.', href: '/calculators/samozanyatyy' },
  { key: 'vat', tab: 'НДС', group: 'Бизнес', title: 'НДС 16%', text: 'Начислить НДС на сумму или выделить его из цены.', href: '/calculators/nds' },
  { key: 'maternity', tab: 'Декретные', group: 'Личное', title: 'Декретные и выплата до 1,5 лет', text: 'Для работниц, ИП и самозанятых с учётом даты декрета.', href: '/calculators/dekretnye' },
  { key: 'jobloss', tab: 'Потеря работы', group: 'Личное', title: 'Выплата по потере работы', text: 'Сумма и срок выплаты ГФСС по правилам 2027 года.', href: '/calculators/poterya-raboty' },
  { key: 'pension', tab: 'Пенсионные', group: 'Личное', title: 'Сколько пенсионных можно снять', text: 'Пороги ЕНПФ по возрасту на 2026 и 2027 годы.', href: '/calculators/pensionnye-nakopleniya' },
  { key: 'vehicle', tab: 'Налог на авто', group: 'Личное', title: 'Транспортный налог', text: 'По объёму двигателя, возрасту машины и месяцам владения.', href: '/calculators/transportnyy-nalog' },
  { key: 'carimport', tab: 'Растаможка авто', group: 'Личное', title: 'Растаможка авто', text: 'Таможня, утильсбор и регистрация машины, которую вы везёте для себя.', href: '/calculators/rastamozhka-avto' },
  { key: 'crypto', tab: 'Крипта', group: 'Личное', title: 'Налог на криптовалюту', text: 'ИПН с прироста: 10% и 15% выше годового порога.', href: '/calculators/crypto' },
]
