// Name confirmed by the owner. Do not invent a photo or credentials.
export const author = {
  name: 'Даниэль Амирханов',
  photo: '', // TODO(owner): provide or confirm the author's photo.
  role: '', // TODO(owner): optionally provide a role without invented credentials.
}

export const hasAuthorProfile = Boolean(author.name.trim() && author.photo.trim())
