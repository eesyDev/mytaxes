// Name confirmed by the owner. Do not invent a photo or credentials:
// every field below must come from the owner. Empty fields are simply omitted
// from the page and from the JSON-LD.
export const author = {
  name: 'Даниэль Амирханов',
  slug: 'daniel-amirkhanov',
  photo: '', // TODO(owner): provide or confirm the author's photo (e.g. '/author.webp').
  role: '', // TODO(owner): e.g. «Налоговый консультант» — only if true.
  // TODO(owner): 2–4 paragraphs: experience, what he works on, how he checks materials.
  bio: [] as string[],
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
