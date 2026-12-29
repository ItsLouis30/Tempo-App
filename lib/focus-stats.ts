/** Respuesta de la función SQL get_focus_stats. Los días son "AAAA-MM-DD". */
export type FocusStats = {
  today: string
  days: Record<string, number>
  /** `id` es null cuando la tarea ya se borró. */
  tasks: { id: string | null; title: string | null; minutes: number }[]
}

export type FocusDay = { day: string; minutes: number }

function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/** Los últimos `count` días hasta hoy, incluidos los que no tienen sesiones. */
export function getLastDays({ days, today }: FocusStats, count: number): FocusDay[] {
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i - count + 1)
    return { day, minutes: days[day] ?? 0 }
  })
}

/** Días seguidos con enfoque. La racha actual no se pierde hasta que acaba el día. */
export function getStreaks({ days, today }: FocusStats) {
  let best = 0
  let length = 0
  let previous = ""

  for (const day of Object.keys(days).sort()) {
    length = previous && addDays(previous, 1) === day ? length + 1 : 1
    best = Math.max(best, length)
    previous = day
  }

  const isAlive = previous === today || previous === addDays(today, -1)
  return { current: isAlive ? length : 0, best }
}

/** Las tareas con más tiempo; el resto se suma en una sola fila. */
export function getTopTasks({ tasks }: FocusStats, count: number) {
  const rows = tasks.map(({ id, title, minutes }) => ({
    key: id ?? "deleted",
    title: title ?? "Tareas eliminadas",
    minutes,
  }))
  if (rows.length <= count + 1) return rows

  const rest = rows.slice(count)
  return [
    ...rows.slice(0, count),
    {
      key: "rest",
      title: `Otras ${rest.length} tareas`,
      minutes: rest.reduce((sum, row) => sum + row.minutes, 0),
    },
  ]
}

/** Marcas del eje desde 0 hasta cubrir el máximo; a partir de una hora, en horas enteras. */
export function getAxisTicks(maxMinutes: number): number[] {
  const step =
    [5, 10, 15, 60, 120, 180, 240].find((s) => s * 4 >= maxMinutes) ??
    Math.ceil(maxMinutes / 240) * 60
  const count = Math.max(1, Math.ceil(maxMinutes / step))
  return Array.from({ length: count + 1 }, (_, i) => i * step)
}

/** 45 → "45 min", 60 → "1 h", 95 → "1 h 35 min" */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

export function formatDay(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("es", { ...options, timeZone: "UTC" })
}
