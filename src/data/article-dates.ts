export interface ArticleDates {
  published?: string
  updated?: string
}

// Display dates only. Existing Open Graph and JSON-LD values are unchanged.
// These values come from the article sources and the history audited in phase 0.
const dates: Readonly<Record<string, ArticleDates>> = {
  'bankrotstvo-fizlica-2027': { published: '2027-01-02', updated: '2027-01-02' },
  'kofeynya-s-soboy-skolko-prinosit': { published: '2027-01-02', updated: '2027-01-02' },
  'kak-otkryt-ip-2027': { published: '2027-01-02', updated: '2027-01-02' },
  'punkt-vydachi-zakazov-dohod': { published: '2027-01-02', updated: '2027-01-02' },
  'pinduoduo-ili-kaspi-chto-zhdet-prodavcov': { published: '2026-12-30', updated: '2026-12-30' },
  'tovar-iz-kitaya-na-prodazhu': { published: '2026-12-30', updated: '2026-12-30' },
  'ii-i-biznes-kakie-nishi-padayut': { published: '2026-12-29', updated: '2026-12-29' },
  'kuda-vlozhit-million-tenge': { published: '2026-12-29', updated: '2026-12-29' },
  'dropshipping-s-chego-nachat': { published: '2026-12-29', updated: '2026-12-29' },
  'treyding-skolko-zarabatyvayut': { published: '2026-12-29', updated: '2026-12-30' },
  'foreks-v-kazahstane': { published: '2026-12-29', updated: '2026-12-30' },
  'finansovaya-piramida-kak-proverit': { published: '2026-12-29', updated: '2026-12-29' },
  'limit-mobilnyh-perevodov-2-mln': { published: '2026-12-29', updated: '2026-12-29' },
  'skolko-prodat-chtoby-zarabotat-million': { published: '2026-12-27', updated: '2026-12-27' },
  'grant-na-biznes-2027': { published: '2026-12-27', updated: '2026-12-27' },
  'zanyatiya-dlya-samozanyatyh-2027': { published: '2026-12-27', updated: '2026-12-27' },
  'opvr-2027': { published: '2026-12-26', updated: '2026-12-26' },
  'nalogi-ip-2027': { published: '2026-12-26', updated: '2026-12-26' },
  '240-forma': { published: '2026-12-26', updated: '2026-12-26' },
  'too-uproshchenka': { published: '2026-12-26', updated: '2026-12-26' },
  'roznichnyi-nalog': { published: '2026-12-26', updated: '2026-12-26' },
  'osms-za-sebya-2027': { published: '2026-12-25', updated: '2026-12-25' },
  'stavka-uproshchenki-po-regionam-2027': { published: '2026-12-25', updated: '2026-12-25' },
  'bolnichnyy-2027': { published: '2026-12-25', updated: '2026-12-25' },
  'kogda-vygodno-brat-otpusk-2027': { published: '2026-12-25', updated: '2027-01-02' },
  'posylki-temu-aliexpress-2027': { published: '2026-12-23', updated: '2026-12-23' },
  'poterya-raboty-vyplaty-2027': { published: '2026-12-23', updated: '2026-12-23' },
  'prignat-mashinu-rastamozhka-2027': { published: '2026-12-23', updated: '2026-12-24' },
  'dekretnye-vyplaty-2027': { published: '2026-12-22', updated: '2026-12-27' },
  'snyat-pensionnye-nakopleniya-2027': { published: '2026-12-22', updated: '2026-12-22' },
  'nalogi-taksistov-kurerov-2027': { published: '2026-12-22', updated: '2026-12-22' },
  'nalogi-chto-izmenitsya-2027': { published: '2026-12-21', updated: '2026-12-21' },
  'uvedomlenie-iz-nalogovoy-chto-delat': { published: '2026-12-21', updated: '2026-12-21' },
  'kuda-uhodit-zarplata-2027': { published: '2026-12-21', updated: '2026-12-21' },
  'ip-ili-too-2027': { published: '2026-12-21', updated: '2026-12-21' },
  'pervyy-sotrudnik-ip-2027': { published: '2026-12-21', updated: '2026-12-21' },
  'nalogi-blogerov-2027': { published: '2026-12-21', updated: '2026-12-29' },
  'dropshipping-nalogi-2027': { published: '2026-12-20', updated: '2026-12-20' },
  'onlayn-shkoly-kursy-nalogi-2027': { published: '2026-12-20', updated: '2026-12-29' },
  'nalogovoe-rezidentstvo-2027': { published: '2026-12-20', updated: '2026-12-20' },
  'dogovor-gph-nalogi-2027': { published: '2026-12-20', updated: '2026-12-20' },
  'prodazhi-kaspi-marketpleysy-nalogi-2027': { published: '2026-12-20', updated: '2026-12-29' },
  'arenda-kvartiry-nalog-2027': { published: '2026-12-17', updated: '2026-12-17' },
  'frilanser-inostrannye-zakazchiki-2027': { published: '2026-12-17', updated: '2026-12-17' },
  'depozity-keshbek-vyigryshi-nalog-2027': { published: '2026-12-17', updated: '2026-12-17' },
  'nalogovyy-kalendar-mart-2027': { published: '2026-12-16', updated: '2027-01-02' },
  'kak-zavesti-vyvesti-kriptu-2027': { published: '2026-12-18', updated: '2026-12-18' },
  'binance-bybit-kazakhstan-2027': { published: '2026-12-18', updated: '2026-12-18' },
  'oplata-kriptoy-nalogi-2027': { published: '2026-12-18', updated: '2026-12-18' },
  'transportnyy-nalog-2027': { published: '2026-12-16', updated: '2026-12-16' },
  'nalog-na-imushchestvo-fizlic-2027': { published: '2026-12-16', updated: '2026-12-16' },
  'nalogovyy-kalendar-fevral-2027': { published: '2026-12-15', updated: '2026-12-15' },
  'ip-za-sebya-2027': { published: '2026-12-15', updated: '2026-12-21' },
  'samozanyatye-2027': { published: '2026-12-15', updated: '2026-12-27' },
  // Publication dates supplied by the owner.
  'edinyy-platezh-2027': { published: '2026-12-01', updated: '2026-12-13' },
  'porog-nds-2027': { published: '2026-12-03', updated: '2026-12-27' },
  'nalogovyy-kalendar-yanvar-2027': { published: '2026-12-06', updated: '2026-12-23' },
  'nalogovaya-registraciya-s-15-dekabrya-2026': { published: '2026-12-12', updated: '2026-12-12' },
  'forma-910-2-polugodie-2026': { published: '2026-11-17', updated: '2026-12-23' },
  'ipn-2027': { published: '2026-11-17', updated: '2026-12-27' },
  'mrp-2027': { published: '2026-11-17', updated: '2026-12-27' },
  'mzp-2027': { published: '2026-11-17', updated: '2026-12-27' },
  'snr-2026': { published: '2026-10-10', updated: '2026-12-23' },
  'oklad-ot-summy-na-ruki': { published: '2026-10-10', updated: '2026-12-24' },
  'pochemu-raschet-zarplaty-otlichaetsya': { published: '2026-10-10', updated: '2026-12-23' },
  // TODO(owner): confirm original publication dates; only the revision is known.
  '270-forma': { updated: '2026-12-23' },
  '250-vs-270': { updated: '2026-12-23' },
  'crypto': { updated: '2026-12-29' },
  'dividendy': { updated: '2026-12-23' },
  'etf-pif': { updated: '2026-12-23' },
  'kerri-forward': { updated: '2026-12-23' },
  'mayning-steyking': { updated: '2026-12-24' },
  'mobile-transfers': { updated: '2026-12-29' },
  'nalichka': { updated: '2026-12-23' },
  'nft': { updated: '2026-12-29' },
  'p2p-karta': { updated: '2026-12-29' },
  'podarki': { updated: '2026-12-23' },
  'zarubezhnie-brokery': { updated: '2026-12-23' },
  'nds-porog': { updated: '2026-12-23' },
  'nalogovye-vychety': { updated: '2026-12-23' },
  'dohod-v-inostrannoy-valyute-deklaraciya': { published: '2026-09-23', updated: '2026-12-18' },
  'inflyaciya-kurs-tenge-rashody-nalogi': { published: '2026-09-23', updated: '2026-12-18' },
  'prodazha-kvartiry-avto': { published: '2026-06-01', updated: '2026-12-23' },
  'kak-zakryt-ip-2027': { published: '2026-12-19', updated: '2026-12-19' },
  'peni-za-prosrochku-naloga-2027': { published: '2026-12-19', updated: '2026-12-19' },
  'nasledstvo-nalogi-2027': { published: '2026-12-19', updated: '2026-12-19' },
}

// Bulk January/May publication dates in the sources are not confirmed, so they are not shown.
export function getArticleDates(slugOrPath: string): ArticleDates {
  const slug = slugOrPath.replace(/^\/blog\//, '').replace(/\/+$/, '')
  return dates[slug] ?? {}
}

export const formatArticleDate = (value: string) =>
  new Intl.DateTimeFormat('ru-KZ', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
