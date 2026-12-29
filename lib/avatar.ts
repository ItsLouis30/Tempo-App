export const AVATAR_EMOJIS = [
  "🦊", "🐱", "🐶", "🐼", "🦉", "🐧", "🦁", "🐺", "🐢", "🐙", "🦋", "🐝",
  "🌙", "🌊", "🔥", "🌵", "🌻", "🍀", "🚀", "🎧", "🎮", "📚", "☕", "⚽",
]

export const AVATAR_COLORS = [
  { name: "Blanco", value: "#FFFFFF" },
  { name: "Amarillo", value: "#FCEE8E" },
  { name: "Coral", value: "#F28B82" },
  { name: "Menta", value: "#A8E6CF" },
  { name: "Celeste", value: "#A7C7E7" },
  { name: "Lavanda", value: "#D7AEFB" },
  { name: "Gris", value: "#4A4A52" },
]

export interface Avatar {
  /** Vacío: se muestran las iniciales. */
  emoji: string
  color: string
}

const DEFAULT_AVATAR: Avatar = { emoji: "", color: AVATAR_COLORS[0].value }

/** Se guarda en profiles.avatar_url como emoji y color: "🦊#A7C7E7", o "#A7C7E7" con iniciales. */
export function parseAvatar(saved: string | null | undefined): Avatar {
  const [emoji, hex] = (saved ?? "").split("#")
  const color = `#${hex}`
  const isValid = (emoji === "" || AVATAR_EMOJIS.includes(emoji)) && AVATAR_COLORS.some(({ value }) => value === color)
  return isValid ? { emoji, color } : DEFAULT_AVATAR
}

export const serializeAvatar = ({ emoji, color }: Avatar) => `${emoji}${color}`

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase()
}
