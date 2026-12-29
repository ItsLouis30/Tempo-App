import { formatMinutes } from "@/lib/focus-stats"

/** Barras horizontales. Cada una lleva su nombre y su valor, así que no necesita leyenda. */
export function TaskFocusChart({ tasks }: { tasks: { key: string; title: string; minutes: number }[] }) {
  const max = Math.max(...tasks.map(({ minutes }) => minutes))

  return (
    <ul className="space-y-4">
      {tasks.map(({ key, title, minutes }) => (
        <li key={key}>
          <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
            <span className="text-white/90 truncate" title={title}>{title}</span>
            <span className="text-white/70 tabular-nums whitespace-nowrap">{formatMinutes(minutes)}</span>
          </div>
          <div className="h-2.5 rounded-r bg-[#338ced]" style={{ width: `${(minutes / max) * 100}%`, minWidth: 2 }} />
        </li>
      ))}
    </ul>
  )
}
