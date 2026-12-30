"use client"

import { useState } from "react"
import { ListChecks, Plus, X } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import type { Subtask } from "@/types"

const MAX_LENGTH = 500

interface SubtaskToggleProps {
  taskTitle: string
  subtasks: Subtask[]
  isOpen: boolean
  onClick: () => void
}

/** Abre la lista de subtareas y, si las hay, dice cuántas van: "2 de 5". */
export function SubtaskToggle({ taskTitle, subtasks, isOpen, onClick }: SubtaskToggleProps) {
  const total = subtasks.length
  const done = subtasks.filter((subtask) => subtask.done).length
  const progress = `${done} de ${total}`

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isOpen}
      aria-label={`Subtareas de ${taskTitle}${total > 0 ? `: ${progress}` : ""}`}
      title="Subtareas"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md p-1.5 text-xs font-medium tabular-nums transition-colors hover:bg-white/10 hover:text-white ${
        isOpen ? "bg-white/10 text-white" : total > 0 && done === total ? "text-[#FCEE8E]" : "text-white/60"
      }`}
    >
      <ListChecks className="h-4 w-4" />
      {total > 0 && progress}
    </button>
  )
}

interface SubtaskListProps {
  taskTitle: string
  subtasks: Subtask[]
  onAdd: (title: string) => void
  onToggle: (subtask: Subtask) => void
  onRename: (subtask: Subtask, title: string) => void
  onRemove: (subtask: Subtask) => void
  /** Texto aún sin añadir, si quien la usa necesita conservarlo. */
  draft?: string
  onDraftChange?: (draft: string) => void
}

export function SubtaskList({ taskTitle, subtasks, onAdd, onToggle, onRename, onRemove, draft, onDraftChange }: SubtaskListProps) {
  const [ownDraft, setOwnDraft] = useState("")
  const newTitle = draft ?? ownDraft
  const setNewTitle = onDraftChange ?? setOwnDraft

  const handleAdd = () => {
    const title = newTitle.trim()
    if (!title) return
    onAdd(title)
    setNewTitle("")
  }

  return (
    // Aquí dentro se escribe y se marca: no debe empezar a arrastrar la tarjeta
    <div
      className="cursor-auto select-text"
      onMouseDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
    >
      {subtasks.length > 0 && (
        <ul aria-label={`Subtareas de ${taskTitle}`}>
          {subtasks.map((subtask) => (
            <SubtaskItem
              key={subtask.id}
              subtask={subtask}
              onToggle={() => onToggle(subtask)}
              onRename={(title) => onRename(subtask, title)}
              onRemove={() => onRemove(subtask)}
            />
          ))}
        </ul>
      )}

      {/* No es un <form>: también se usa dentro del formulario de la tarea */}
      <div className="flex items-center gap-2.5 py-1">
        <Plus className="h-[18px] w-[18px] shrink-0 text-white/40" aria-hidden="true" />
        <input
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return
            event.preventDefault()
            handleAdd()
          }}
          // Si aún no hay ninguna, se abrió para escribir la primera
          autoFocus={subtasks.length === 0}
          maxLength={MAX_LENGTH}
          enterKeyHint="done"
          placeholder="Añadir subtarea"
          aria-label={`Añadir subtarea a ${taskTitle}`}
          className="min-w-0 flex-1 bg-transparent py-1 text-sm text-white placeholder:text-white/50 focus:outline-none"
        />
        {newTitle.trim() && (
          <button type="button" onClick={handleAdd} className="shrink-0 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20">
            Añadir
          </button>
        )}
      </div>
    </div>
  )
}

interface SubtaskItemProps {
  subtask: Subtask
  onToggle: () => void
  onRename: (title: string) => void
  onRemove: () => void
}

function SubtaskItem({ subtask, onToggle, onRename, onRemove }: SubtaskItemProps) {
  // Texto que se está escribiendo; null si no se está editando
  const [draft, setDraft] = useState<string | null>(null)

  const finishEditing = () => {
    const title = draft?.trim()
    setDraft(null)
    if (title && title !== subtask.title) onRename(title)
  }

  return (
    <li className="group/subtask flex items-start gap-2.5 py-1">
      <Checkbox
        checked={subtask.done}
        onCheckedChange={onToggle}
        aria-label={subtask.title}
        className="mt-1 h-[18px] w-[18px] rounded border-2 border-white/30 data-[state=checked]:border-[#FCEE8E] data-[state=checked]:bg-[#FCEE8E] data-[state=checked]:text-black"
      />

      {draft === null ? (
        <button
          type="button"
          onClick={() => setDraft(subtask.title)}
          title="Editar subtarea"
          className="min-w-0 flex-1 cursor-text break-words py-0.5 text-left text-sm"
        >
          <span data-done={subtask.done} className={`task-strike ${subtask.done ? "text-white/50" : "text-white/85"}`}>
            {subtask.title}
          </span>
        </button>
      ) : (
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={finishEditing}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault() // no debe guardar también la tarea
              finishEditing()
            }
            if (event.key === "Escape") setDraft(null)
          }}
          autoFocus
          maxLength={MAX_LENGTH}
          aria-label="Editar subtarea"
          className="min-w-0 flex-1 rounded bg-white/10 px-1.5 py-0.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-white/30"
        />
      )}

      {/* Con ratón aparece al pasar por encima; en táctil está siempre */}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Eliminar subtarea ${subtask.title}`}
        title="Eliminar subtarea"
        className="shrink-0 rounded p-1 text-white/50 transition hover:bg-white/10 hover:text-red-400 focus-visible:opacity-100 group-hover/subtask:opacity-100 [@media(hover:hover)]:opacity-0"
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  )
}
