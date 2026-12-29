import { Repeat } from "lucide-react"
import { toDateTimeLocalValue } from "@/lib/peru-time"
import { describeRecurrence } from "@/lib/recurrence"
import type { Task } from "@/types"

/** "cada lunes", solo en las tareas que se repiten. */
export function RecurrenceLabel({ task }: { task: Task }) {
  if (!task.recurrence) return null
  return (
    <span className="inline-flex items-center gap-1 text-xs text-white/60">
      <Repeat className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="sr-only">Se repite</span>
      {describeRecurrence(task.recurrence, toDateTimeLocalValue(task.due_date))}
    </span>
  )
}
