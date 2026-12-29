const TIME_ZONE = "America/Lima"

const WEEKDAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/** Hora de las tareas que vencen "ese día", sin una hora concreta. */
export const END_OF_DAY = "23:59"

const localFormatter = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TIME_ZONE,
})

/** Fecha guardada (ISO) → "AAAA-MM-DDTHH:MM" en hora de Perú, como la espera datetime-local. */
export function toDateTimeLocalValue(value: string | Date | null): string {
  if (!value) return ""
  const parts = localFormatter.formatToParts(new Date(value))
  const get = (type: string) => parts.find((p) => p.type === type)?.value
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`
}

/** "AAAA-MM-DDTHH:MM" en hora de Perú (UTC-5, sin horario de verano) → ISO para guardar. */
export function toPeruISOString(localValue: string): string {
  if (!localValue) return ""
  return new Date(`${localValue}:00-05:00`).toISOString()
}

/** Suma días a "AAAA-MM-DD". */
export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export const getWeekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay()

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

/** "17:00" → "5:00 p. m." */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":")
  const hour = Number(hours)
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "a. m." : "p. m."}`
}

/**
 * Fecha límite para leer de un vistazo: "hoy, 5:00 p. m.", "mañana", "hace 3 días",
 * "vie 15 ene". Recibe ambas fechas en hora de Perú ("AAAA-MM-DDTHH:MM").
 */
export function formatDue(due: string, now: string): string {
  const [day, time] = due.split("T")
  const today = now.slice(0, 10)
  const distance = daysBetween(today, day)

  if (distance < -1 && distance >= -30) return `hace ${-distance} días`

  const [year, month, date] = day.split("-").map(Number)
  let label: string
  if (distance === 0) label = "hoy"
  else if (distance === 1) label = "mañana"
  else if (distance === -1) label = "ayer"
  else {
    label = `${WEEKDAYS[getWeekday(day)]} ${date} ${MONTHS[month - 1]}`
    // El año solo hace falta si la fecha queda lejos
    if (year !== Number(today.slice(0, 4)) && Math.abs(distance) > 60) label += ` ${year}`
  }

  return time === END_OF_DAY ? label : `${label}, ${formatTime(time)}`
}
