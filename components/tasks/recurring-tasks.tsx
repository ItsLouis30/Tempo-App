"use client"

import { useRef, useState } from "react"
import { ChevronDown, Trash2 } from "lucide-react"
import { mutate } from "swr"
import { PanelDialog } from "@/components/ui/panel-dialog"
import { formatDue, toDateTimeLocalValue } from "@/lib/peru-time"
import { RECURRENCE_OPTIONS, type Recurrence } from "@/lib/recurrence"
import { createClient } from "@/lib/supabase/client"
import type { Task } from "@/types"

interface RecurringTasksProps {
  userId: string
  /** Sin definir mientras cargan. */
  tasks: Task[] | undefined
  open: boolean
  onClose: () => void
  onChanged: (taskId: string, recurrence: Recurrence | null) => void
  onDelete: (task: Task) => void
}

/** Todas las tareas que se repiten, para cambiar cada cuánto, pararlas o eliminarlas. */
export function RecurringTasks({ open, onClose, ...props }: RecurringTasksProps) {
  return (
    <PanelDialog open={open} title="Tareas que se repiten" onClose={onClose}>
      <RecurringTasksContent {...props} />
    </PanelDialog>
  )
}

// Las que no tienen fecha van al final
const byDueDate = (a: Task, b: Task) =>
  (a.due_date ? Date.parse(a.due_date) : Infinity) - (b.due_date ? Date.parse(b.due_date) : Infinity) || 0

function RecurringTasksContent({ userId, tasks, onChanged, onDelete }: Omit<RecurringTasksProps, "open" | "onClose">) {
  const [error, setError] = useState<string>()
  // Las que se dejan de repetir siguen a la vista hasta cerrar, por si fue sin querer
  const [changedIds, setChangedIds] = useState<string[]>([])
  // En fila: si se cambia dos veces seguidas, manda el último cambio
  const queue = useRef<Promise<void>>(Promise.resolve())

  // De cada repetición solo está viva la pendiente; las completadas ya crearon la siguiente
  const recurring = tasks
    ?.filter((task) => task.status !== "done" && (task.recurrence || changedIds.includes(task.id)))
    .sort(byDueDate)

  const handleChange = (task: Task, recurrence: Recurrence | null) => {
    const key = `tasks-${userId}`
    const show = (value: Recurrence | null) => {
      mutate<Task[]>(
        key,
        (current) => current?.map((item) => (item.id === task.id ? { ...item, recurrence: value } : item)),
        { revalidate: false }
      )
      onChanged(task.id, value)
    }

    setError(undefined)
    setChangedIds((ids) => [...ids, task.id])
    show(recurrence)
    queue.current = queue.current.then(async () => {
      const { error } = await createClient().from("tasks").update({ recurrence }).eq("id", task.id)
      if (!error) return
      console.error("Error updating recurrence:", error)
      show(task.recurrence ?? null)
      setError(`No se pudo cambiar "${task.title}". Inténtalo de nuevo.`)
    })
  }

  if (!recurring) return <p className="py-2 text-sm text-white/60">Cargando...</p>

  if (recurring.length === 0) {
    return (
      <p className="py-2 text-sm text-white/60">
        Ninguna tarea se repite. Para crear una, escribe por ejemplo «gym cada lunes».
      </p>
    )
  }

  const now = toDateTimeLocalValue(new Date())

  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <ul data-lenis-prevent className="-mx-2 min-h-0 divide-y divide-white/5 overflow-y-auto overscroll-contain px-2">
        {recurring.map((task) => (
          <RecurringRow
            key={task.id}
            task={task}
            now={now}
            onChange={(recurrence) => handleChange(task, recurrence)}
            onDelete={() => onDelete(task)}
          />
        ))}
      </ul>
      <p className="text-xs text-white/50">Al completar una, se crea la siguiente con su nueva fecha.</p>
    </>
  )
}

interface RecurringRowProps {
  task: Task
  /** Hora de Perú, "AAAA-MM-DDTHH:MM". */
  now: string
  onChange: (recurrence: Recurrence | null) => void
  onDelete: () => void
}

function RecurringRow({ task, now, onChange, onDelete }: RecurringRowProps) {
  const due = toDateTimeLocalValue(task.due_date)
  const isOverdue = due !== "" && due < now

  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm">{task.title}</p>
        <p className={`mt-0.5 text-xs ${isOverdue ? "text-red-300" : "text-white/50"}`}>
          {due ? `${isOverdue ? "Venció" : "Vence"} ${formatDue(due, now)}` : "Sin fecha"}
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="relative">
          <select
            value={task.recurrence ?? ""}
            onChange={(event) => onChange((event.target.value || null) as Recurrence | null)}
            aria-label={`Cada cuánto se repite ${task.title}`}
            className="cursor-pointer appearance-none rounded-md border border-white/10 bg-white/5 py-2 pl-3 pr-7 text-xs text-white focus:outline-none focus:ring-1 focus:ring-white/30 [&>option]:bg-black [&>option]:text-white"
          >
            {RECURRENCE_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            <option value="">No se repite</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
        </div>

        <button
          type="button"
          onClick={onDelete}
          aria-label={`Eliminar ${task.title}`}
          title="Eliminar"
          className="-mr-2 shrink-0 rounded-md p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}
