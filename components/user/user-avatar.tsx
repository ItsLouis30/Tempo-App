import { type Avatar, getInitials } from "@/lib/avatar"

const SIZES = {
  md: { box: "h-10 w-10", emoji: "text-xl", initials: "text-base" },
  lg: { box: "h-24 w-24", emoji: "text-5xl", initials: "text-3xl" },
}

/** Emoji elegido o, si no hay, las iniciales, sobre su color. */
export function UserAvatar({ avatar, name, size = "md" }: { avatar: Avatar; name: string; size?: keyof typeof SIZES }) {
  const { box, emoji, initials } = SIZES[size]
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: avatar.color }}
      className={`flex shrink-0 select-none items-center justify-center rounded-full font-semibold leading-none transition-colors ${box} ${
        avatar.emoji ? emoji : initials
      } ${avatar.color === "#4A4A52" ? "text-white" : "text-black"}`}
    >
      {avatar.emoji || getInitials(name)}
    </span>
  )
}
