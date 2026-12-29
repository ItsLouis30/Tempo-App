import type { Task } from "@/types"
import { toDateTimeLocalValue } from "@/lib/peru-time"

export interface TodayGroups {
  overdue: Task[]
  today: Task[]
  upcoming: Task[]
  undated: Task[]
}

/** Reparte las tareas pendientes según su fecha límite, de la más urgente a la menos. */
export function groupByDueDate(tasks: Task[], now: Date): TodayGroups {
  const groups: TodayGroups = { overdue: [], today: [], upcoming: [], undated: [] }
  const today = toDateTimeLocalValue(now).slice(0, 10)

  for (const task of tasks) {
    if (task.status === "done") continue
    if (!task.due_date) groups.undated.push(task)
    else if (new Date(task.due_date) < now) groups.overdue.push(task)
    else if (toDateTimeLocalValue(task.due_date).startsWith(today)) groups.today.push(task)
    else groups.upcoming.push(task)
  }

  // A igual fecha, primero la prioridad más alta (1 = alta); si no, el orden que ya tenían
  const byDueDate = (a: Task, b: Task) =>
    Date.parse(a.due_date!) - Date.parse(b.due_date!) || a.priority - b.priority
  groups.overdue.sort(byDueDate)
  groups.today.sort(byDueDate)
  groups.upcoming.sort(byDueDate)

  return groups
}
