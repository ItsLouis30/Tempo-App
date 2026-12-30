"use client"

import { useEffect, useRef, useState } from "react"
import { Pencil, Plus, Trash2, X } from "lucide-react"
import { TagForm } from "@/components/tasks/tag-form"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useTags } from "@/hooks/use-tags"
import type { Tag, Task } from "@/types"

interface TagManagerProps {
  userId: string
  /** Sin definir mientras cargan: entonces no se dice en cuántas se usa cada etiqueta. */
  tasks: Task[] | undefined
  open: boolean
  onClose: () => void
  onUpdated: (tag: Tag) => void
  onDeleted: (tagId: string) => void
}

/** Usa <dialog> nativo, como ConfirmDialog, para quedar por encima de las demás ventanas. */
export function TagManager({ open, onClose, ...props }: TagManagerProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="tag-manager-title"
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onClick={(event) => {
        // El propio <dialog> solo recibe el clic si es fuera del contenido
        if (event.target === event.currentTarget) onClose()
      }}
      className="!m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/10 bg-[#1C1C1E] p-0 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      {/* Se monta al abrir, para no conservar una edición a medias */}
      {open && <TagManagerContent onClose={onClose} {...props} />}
    </dialog>
  )
}

function TagManagerContent({ userId, tasks, onClose, onUpdated, onDeleted }: Omit<TagManagerProps, "open">) {
  const { tags, isReady, hasError, createTag, updateTag, deleteTag } = useTags(userId)
  // "new" para crear, el id de la etiqueta que se edita, o null
  const [editing, setEditing] = useState<string | null>(null)
  const [tagToDelete, setTagToDelete] = useState<Tag | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()

  const countTasks = (tagId: string) => tasks?.filter((task) => task.tags?.some((tag) => tag.id === tagId)).length

  const startEditing = (target: string) => {
    setDeleteError(undefined)
    setEditing(target)
  }

  const handleDelete = async () => {
    if (!tagToDelete) return

    setIsDeleting(true)
    const { error } = await deleteTag(tagToDelete.id)
    setIsDeleting(false)
    setTagToDelete(null)
    setDeleteError(error)
    if (!error) onDeleted(tagToDelete.id)
  }

  return (
    <div className="flex max-h-[80dvh] flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 id="tag-manager-title" className="text-lg font-semibold">
          Administrar etiquetas
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="rounded-md p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {deleteError && (
        <p role="alert" className="text-sm text-red-400">
          {deleteError}
        </p>
      )}

      <div data-lenis-prevent className="-mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2">
        {hasError ? (
          <p role="alert" className="py-2 text-sm text-red-400">
            No se pudieron cargar tus etiquetas. Revisa tu conexión.
          </p>
        ) : !isReady ? (
          <p className="py-2 text-sm text-white/60">Cargando...</p>
        ) : tags.length === 0 && editing !== "new" ? (
          <p className="py-2 text-sm text-white/60">Aún no tienes etiquetas. Sirven para agrupar y filtrar tus tareas.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {tags.map((tag) => (
              <li key={tag.id} className="py-2">
                {editing === tag.id ? (
                  <div className="py-2">
                    <TagForm
                      tag={tag}
                      onCancel={() => setEditing(null)}
                      onSave={async (values) => {
                        const { tag: saved, error } = await updateTag(tag, values)
                        if (saved) {
                          onUpdated(saved)
                          setEditing(null)
                        }
                        return error
                      }}
                    />
                  </div>
                ) : (
                  <TagRow
                    tag={tag}
                    count={countTasks(tag.id)}
                    onEdit={() => startEditing(tag.id)}
                    onDelete={() => setTagToDelete(tag)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing === "new" ? (
        <div className="border-t border-white/10 pt-4">
          <TagForm
            onCancel={() => setEditing(null)}
            onSave={async (values) => {
              const { tag, error } = await createTag(values)
              if (tag) setEditing(null)
              return error
            }}
          />
        </div>
      ) : (
        isReady && (
          <button
            type="button"
            onClick={() => startEditing("new")}
            className="flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/10"
          >
            <Plus className="h-4 w-4" />
            Nueva etiqueta
          </button>
        )
      )}

      <ConfirmDialog
        open={tagToDelete !== null}
        title={`¿Eliminar "${tagToDelete?.name ?? ""}"?`}
        description={describeDeletion(tagToDelete ? countTasks(tagToDelete.id) : undefined)}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setTagToDelete(null)}
      />
    </div>
  )
}

const formatCount = (count: number) => (count === 1 ? "1 tarea" : `${count} tareas`)

function describeDeletion(count: number | undefined) {
  if (count === undefined) return "Se quitará de las tareas que la usen; las tareas no se borran."
  if (count === 0) return "No la usa ninguna tarea. Esta acción no se puede deshacer."
  return `Se quitará de ${formatCount(count)}; las tareas no se borran. Esta acción no se puede deshacer.`
}

interface TagRowProps {
  tag: Tag
  count: number | undefined
  onEdit: () => void
  onDelete: () => void
}

function TagRow({ tag, count, onEdit, onDelete }: TagRowProps) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="h-3 w-3 shrink-0 rounded-full"
        style={{ backgroundColor: tag.color || "#888" }}
      />
      <span className="min-w-0 flex-1 break-words text-sm">{tag.name}</span>
      {count !== undefined && (
        <span className="shrink-0 text-xs tabular-nums text-white/50">
          {count === 0 ? "Sin usar" : formatCount(count)}
        </span>
      )}
      <div className="flex shrink-0">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar etiqueta ${tag.name}`}
          title="Editar"
          className="rounded-md p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Eliminar etiqueta ${tag.name}`}
          title="Eliminar"
          className="rounded-md p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
