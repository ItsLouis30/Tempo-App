import { useMemo, useRef } from "react"
import useSWR from "swr"
import { useRadixToast } from "@/components/ui/toast-provider"
import { createClient } from "@/lib/supabase/client"
import type { Subtask } from "@/types"

type SubtaskChange = Partial<Pick<Subtask, "title" | "done">>
type SaveResult = PromiseLike<{ error: unknown }>

const COLUMNS = "id, task_id, title, done, position"
const NO_SUBTASKS: Subtask[] = []

/** Una subtarea nueva, al final de las que ya hay. */
export function createSubtask(taskId: string, title: string, existing: Subtask[]): Subtask {
  return { id: crypto.randomUUID(), task_id: taskId, title, done: false, position: (existing.at(-1)?.position ?? 0) + 1 }
}

async function fetchSubtasks(userId: string): Promise<Subtask[]> {
  // Supabase devuelve 1000 filas como máximo: así llegan siempre las más nuevas
  const { data, error } = await createClient()
    .from("subtasks")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching subtasks:", error)
    throw error // SWR conserva las que ya había y reintenta
  }

  return data
}

/** Subtareas del usuario. Los cambios se ven al instante y se guardan por detrás. */
export function useSubtasks(userId: string) {
  const { showToast } = useRadixToast()
  const { data, mutate } = useSWR(`subtasks-${userId}`, () => fetchSubtasks(userId))

  const byTask = useMemo(() => {
    const groups = new Map<string, Subtask[]>()
    for (const subtask of data ?? []) {
      groups.set(subtask.task_id, [...(groups.get(subtask.task_id) ?? []), subtask])
    }
    groups.forEach((group) => group.sort((a, b) => a.position - b.position))
    return groups
  }, [data])

  // En fila: un cambio nunca puede llegar al servidor antes que la subtarea que cambia
  const queue = useRef<Promise<void>>(Promise.resolve())
  const pendingCount = useRef(0)

  const show = (update: (subtasks: Subtask[]) => Subtask[]) =>
    mutate((current) => update(current ?? []), { revalidate: false })

  const save = (send: () => SaveResult, revert: () => void) => {
    pendingCount.current++
    queue.current = queue.current.then(async () => {
      try {
        const { error } = await send()
        if (error) throw error
      } catch (error) {
        console.error("Error saving subtask:", error)
        revert()
        showToast("Error ✖", "No se pudo guardar la subtarea. Inténtalo de nuevo.")
      }
      pendingCount.current--
      // Con todo guardado, se comprueba contra el servidor
      if (pendingCount.current === 0) mutate()
    })
  }

  const getTable = () => createClient().from("subtasks")
  const insert = (added: Subtask[]) => {
    const ids = new Set(added.map(({ id }) => id))
    show((subtasks) => [...subtasks, ...added])
    save(
      () => getTable().insert(added),
      () => show((subtasks) => subtasks.filter(({ id }) => !ids.has(id)))
    )
  }

  const addSubtask = (taskId: string, title: string) =>
    insert([createSubtask(taskId, title, byTask.get(taskId) ?? NO_SUBTASKS)])

  /** Guarda las que se escribieron antes de crear la tarea. */
  const addDraftSubtasks = (taskId: string, drafts: Subtask[]) => {
    if (drafts.length > 0) insert(drafts.map((draft) => ({ ...draft, task_id: taskId })))
  }

  const updateSubtask = (subtask: Subtask, change: SubtaskChange) => {
    const apply = (values: SubtaskChange) =>
      show((subtasks) => subtasks.map((item) => (item.id === subtask.id ? { ...item, ...values } : item)))

    apply(change)
    save(
      () => getTable().update(change).eq("id", subtask.id),
      () => apply({ title: subtask.title, done: subtask.done })
    )
  }

  const removeSubtask = (subtask: Subtask) => {
    show((subtasks) => subtasks.filter(({ id }) => id !== subtask.id))
    save(
      () => getTable().delete().eq("id", subtask.id),
      () => show((subtasks) => [...subtasks, subtask])
    )
    showToast("Subtarea eliminada", subtask.title, {
      action: { label: "Deshacer", onClick: () => insert([subtask]) },
    })
  }

  return {
    /** Falso mientras cargan o si no se pudieron leer: entonces no se muestran. */
    isReady: data !== undefined,
    getSubtasks: (taskId: string) => byTask.get(taskId) ?? NO_SUBTASKS,
    addSubtask,
    addDraftSubtasks,
    updateSubtask,
    removeSubtask,
  }
}
