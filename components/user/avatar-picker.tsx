import { Check } from "lucide-react"
import { UserAvatar } from "@/components/user/user-avatar"
import { type Avatar, AVATAR_COLORS, AVATAR_EMOJIS, getInitials } from "@/lib/avatar"

interface AvatarPickerProps {
  avatar: Avatar
  name: string
  onChange: (avatar: Avatar) => void
}

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"

export function AvatarPicker({ avatar, name, onChange }: AvatarPickerProps) {
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
      <UserAvatar avatar={avatar} name={name} size="lg" />

      <div className="w-full min-w-0 space-y-5">
        <div role="group" aria-labelledby="avatar-emoji-label">
          <p id="avatar-emoji-label" className="mb-2 text-sm font-medium text-white/80">Avatar</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5">
            {["", ...AVATAR_EMOJIS].map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-pressed={avatar.emoji === emoji}
                aria-label={emoji || "Usar mis iniciales"}
                title={emoji ? undefined : "Usar mis iniciales"}
                onClick={() => onChange({ ...avatar, emoji })}
                className={`flex h-10 items-center justify-center rounded-xl transition-colors ${FOCUS} ${
                  emoji ? "text-xl" : "text-sm font-semibold text-white"
                } ${avatar.emoji === emoji ? "bg-white/20 ring-1 ring-white/60" : "bg-white/5 hover:bg-white/10"}`}
              >
                {emoji || getInitials(name) || "—"}
              </button>
            ))}
          </div>
        </div>

        <div role="group" aria-labelledby="avatar-color-label">
          <p id="avatar-color-label" className="mb-2 text-sm font-medium text-white/80">Color de fondo</p>
          <div className="flex flex-wrap gap-2.5">
            {AVATAR_COLORS.map(({ name: label, value }) => (
              <button
                key={value}
                type="button"
                aria-pressed={avatar.color === value}
                aria-label={label}
                title={label}
                onClick={() => onChange({ ...avatar, color: value })}
                style={{ backgroundColor: value }}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/20 transition-transform hover:scale-110 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-black`}
              >
                {avatar.color === value && (
                  <Check className={`h-4 w-4 ${value === "#4A4A52" ? "text-white" : "text-black"}`} />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
