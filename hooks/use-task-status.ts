import { useEffect, useRef, useState } from "react"
import { mutate } from "swr"
import { useRadixToast } from "@/components/ui/toast-provider"
import { createClient } from "@/lib/supabase/client"
import { toDateTimeLocalValue } from "@/lib/peru-time"
import { describeRecurrence } from "@/lib/recurrence"
import { groupByDueDate } from "@/lib/today-tasks"
import type { Task } from "@/types"

type TaskStatus = Pick<Task, "status" | "progress">

const DONE: TaskStatus = { status: "done", progress: 100 }
const PENDING: TaskStatus = { status: "pending", progress: 0 }

const DONE_MESSAGES = ["¡Hecho!", "Bien hecho.", "Listo, terminada.", "Buen trabajo.", "Una menos."]
// Lo que dura el brillo de la tarjeta (.task-completed)
const HIGHLIGHT_MS = 1400

/** ¿Era lo último que quedaba para hoy, contando lo atrasado? */
function isLastForToday(tasks: Task[], task: Task): boolean {
  const { overdue, today } = groupByDueDate(tasks, new Date())
  const due = [...overdue, ...today]
  return due.length === 1 && due[0].id === task.id
}

/** Marca y desmarca tareas al instante: la pantalla cambia ya y se guarda por detrás. */
export function useTaskStatus(userId: string, tasks: Task[]) {
  const { showToast } = useRadixToast()
  // Último guardado en curso de cada tarea
  const pendingSaves = useRef(new Map<string, Promise<void>>())
  const key = `tasks-${userId}`

  const [justCompletedId, setJustCompletedId] = useState<string | null>(null)
  useEffect(() => {
    if (!justCompletedId) return
    const timer = setTimeout(() => setJustCompletedId(null), HIGHLIGHT_MS)
    return () => clearTimeout(timer)
  }, [justCompletedId])

  /** Resalta una tarea que se acaba de terminar. */
  const celebrate = (task: Task, undo?: () => void) => {
    setJustCompletedId(task.id)
    const repeats = task.recurrence && describeRecurrence(task.recurrence, toDateTimeLocalValue(task.due_date))
    const action = undo && { label: "Deshacer", onClick: undo }

    if (isLastForToday(tasks, task)) {
      showToast("Terminaste lo de hoy", "Ya no queda nada para hoy.", { action, celebrate: true })
    } else {
      const message = DONE_MESSAGES[Math.floor(Math.random() * DONE_MESSAGES.length)]
      showToast(message, repeats ? `${task.title}. Se repite ${repeats}.` : task.title, { action, celebrate: true })
    }
  }

  const show = (taskId: string, change: TaskStatus) =>
    mutate<Task[]>(
      key,
      (tasks) => tasks?.map((task) => (task.id === taskId ? { ...task, ...change } : task)),
      { revalidate: false }
    )

  const setStatus = ({ id: taskId, recurrence }: Task, next: TaskStatus, previous: TaskStatus) => {
    show(taskId, next)

    const save = async () => {
      const { error } = await createClient().from("tasks").update(next).eq("id", taskId)
      if (!error) return

      console.error("Error updating task:", error)
      // Si se volvió a pulsar mientras tanto, manda ese cambio
      if (pendingSaves.current.get(taskId) === current) show(taskId, previous)
      showToast("Error ✖", "No se pudo guardar el cambio. Inténtalo de nuevo.")
    }

    // En fila: "Deshacer" nunca puede llegar al servidor antes que lo que deshace
    const current: Promise<void> = (pendingSaves.current.get(taskId) ?? Promise.resolve())
      .then(save)
      .finally(() => {
        if (pendingSaves.current.get(taskId) === current) pendingSaves.current.delete(taskId)
        // Con todo guardado, se comprueba contra el servidor
        if (pendingSaves.current.size === 0) mutate(key)
        // La siguiente de una tarea repetitiva llega con sus propias subtareas
        if (recurrence) mutate(`subtasks-${userId}`)
      })
    pendingSaves.current.set(taskId, current)
  }

  const toggleComplete = (task: Task) => {
    const previous: TaskStatus = { status: task.status, progress: task.progress ?? 0 }
    if (task.status === "done") {
      setStatus(task, PENDING, previous)
      return
    }

    setStatus(task, DONE, previous)
    celebrate(task, () => setStatus(task, previous, DONE))
  }

  return { toggleComplete, celebrate, justCompletedId }
}
