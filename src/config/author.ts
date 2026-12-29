// Name confirmed by the owner. Do not invent a photo or credentials:
// every field below must come from the owner. Empty fields are simply omitted
// from the page and from the JSON-LD.
export const author = {
  name: 'Даниэль Амирханов',
  slug: 'daniel-amirkhanov',
  photo: '/daniel-amirkhanov.webp', // provided by the owner, 27.12.2026
  role: 'Трейдер и индивидуальный предприниматель', // confirmed by the owner, 27.12.2026
  // TODO(owner): add experience: how long he has traded and run a business, how he checks materials.
  bio: [
    'Даниэль Амирханов — трейдер и индивидуальный предприниматель. Для MyTaxes.kz пишет о налогах ИП и самозанятых, криптовалюте, трейдинге, зарплатах и выплатах в Казахстане.',
  ] as string[],
  // TODO(owner): topics, e.g. ['Налоги ИП', 'Декларация 270.00', 'Налогообложение криптовалют'].
  knowsAbout: [] as string[],
  // TODO(owner): certificates, membership in professional bodies, education — only real ones.
  credentials: [] as string[],
  // TODO(owner): public profiles: LinkedIn, Telegram channel, etc.
  sameAs: [] as string[],
}

export const authorPath = `/avtor/${author.slug}`
export const hasAuthorProfile = Boolean(author.name.trim() && author.photo.trim())
// The profile page is indexed and linked only after a real bio is provided.
export const hasAuthorPage = author.bio.length > 0
