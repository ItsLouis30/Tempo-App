// Avisar de recordatorios vencidos una sola vez por dispositivo. Se guarda en
// localStorage porque `sent` significa "descartado por el usuario".

const STORAGE_KEY = "tempo-notified-reminders"
const MAX_STORED = 500

/** Evento que avisa al panel de que se creó o borró un recordatorio. */
export const REMINDERS_CHANGED_EVENT = "tempo:reminders-changed"

// Respaldo si localStorage no está disponible
const notifiedInMemory = new Set<string>()

function readNotified(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

/** Devuelve los recordatorios vencidos aún no avisados y los marca como avisados. */
export function takeDueReminders<T extends { id: string; remind_at: string }>(
  reminders: T[],
  now = Date.now()
): T[] {
  const overdue = reminders.filter((r) => new Date(r.remind_at).getTime() <= now)
  if (overdue.length === 0) return []

  const stored = readNotified()
  const known = new Set([...stored, ...notifiedInMemory])
  const keyOf = (r: T) => `${r.id}@${r.remind_at}`
  const due = overdue.filter((r) => !known.has(keyOf(r)))
  if (due.length === 0) return []

  const keys = due.map(keyOf)
  keys.forEach((key) => notifiedInMemory.add(key))
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...stored, ...keys].slice(-MAX_STORED)))
  } catch {
    // Sin almacenamiento: queda la copia en memoria
  }
  return due
}
