import { useRef } from "react"
import { mutate } from "swr"
import { useRadixToast } from "@/components/ui/toast-provider"
import { createClient } from "@/lib/supabase/client"
import type { Task } from "@/types"

type TaskStatus = Pick<Task, "status" | "progress">

const DONE: TaskStatus = { status: "done", progress: 100 }
const PENDING: TaskStatus = { status: "pending", progress: 0 }

/** Marca y desmarca tareas al instante: la pantalla cambia ya y se guarda por detrás. */
export function useTaskStatus(userId: string) {
  const { showToast } = useRadixToast()
  // Último guardado en curso de cada tarea
  const pendingSaves = useRef(new Map<string, Promise<void>>())
  const key = `tasks-${userId}`

  const show = (taskId: string, change: TaskStatus) =>
    mutate<Task[]>(
      key,
      (tasks) => tasks?.map((task) => (task.id === taskId ? { ...task, ...change } : task)),
      { revalidate: false }
    )

  const setStatus = (taskId: string, next: TaskStatus, previous: TaskStatus) => {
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
      })
    pendingSaves.current.set(taskId, current)
  }

  const toggleComplete = (task: Task) => {
    const previous: TaskStatus = { status: task.status, progress: task.progress ?? 0 }
    if (task.status === "done") {
      setStatus(task.id, PENDING, previous)
      return
    }

    setStatus(task.id, DONE, previous)
    showToast("Tarea completada ✔", task.title, {
      label: "Deshacer",
      onClick: () => setStatus(task.id, previous, DONE),
    })
  }

  return { toggleComplete }
}
