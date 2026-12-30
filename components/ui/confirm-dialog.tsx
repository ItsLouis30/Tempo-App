"use client"

import { useEffect, useId, useRef } from "react"

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  isLoading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Usa <dialog> nativo: gestiona el foco, la tecla Escape y queda por encima de todo. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(e) => {
        e.preventDefault()
        if (!isLoading) onCancel()
      }}
      onClick={(e) => {
        // El propio <dialog> solo recibe el clic si es fuera del contenido
        if (e.target === e.currentTarget && !isLoading) onCancel()
      }}
      className="!m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/10 bg-[#1C1C1E] p-0 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-6">
        <h3 id={`${id}-title`} className="text-lg font-semibold break-words">
          {title}
        </h3>
        <p id={`${id}-description`} className="text-sm text-white/60">
          {description}
        </p>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            disabled={isLoading}
            className="rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm font-medium transition-colors hover:bg-white/10 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="rounded-full bg-red-500 px-5 py-2 text-sm font-medium transition-colors hover:bg-red-600 disabled:opacity-50"
          >
            {isLoading ? "Eliminando..." : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
