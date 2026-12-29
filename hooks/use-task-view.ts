import { useSyncExternalStore } from "react"

const VIEWS = ["today", "kanban", "list"] as const
export type TaskView = (typeof VIEWS)[number]

const STORAGE_KEY = "tempo_task_view"
const listeners = new Set<() => void>()
// Si el navegador no deja guardar, la elección dura hasta recargar
let chosen: TaskView | null = null

function readView(): TaskView {
  if (chosen) return chosen
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return VIEWS.find((view) => view === saved) ?? "today"
  } catch {
    return "today"
  }
}

function setView(view: TaskView) {
  chosen = view
  try {
    localStorage.setItem(STORAGE_KEY, view)
  } catch {}
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Vista de las tareas; recuerda en este navegador la última que se eligió. */
export function useTaskView() {
  const view = useSyncExternalStore<TaskView>(subscribe, readView, () => "today")
  return [view, setView] as const
}
