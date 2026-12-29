import { getWeekday } from "@/lib/peru-time"

export type Recurrence = "daily" | "weekdays" | "weekly" | "monthly" | "yearly"

export const RECURRENCE_OPTIONS: { value: Recurrence; label: string }[] = [
  { value: "daily", label: "Cada día" },
  { value: "weekdays", label: "De lunes a viernes" },
  { value: "weekly", label: "Cada semana" },
  { value: "monthly", label: "Cada mes" },
  { value: "yearly", label: "Cada año" },
]

const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]

/** "cada mes", "cada lunes"... `due` va en hora de Perú ("AAAA-MM-DDTHH:MM") o vacío. */
export function describeRecurrence(recurrence: Recurrence, due: string): string {
  if (recurrence === "weekly" && due) return `cada ${WEEKDAYS[getWeekday(due.slice(0, 10))]}`
  return RECURRENCE_OPTIONS.find(({ value }) => value === recurrence)!.label.toLowerCase()
}
