"use client"

import { useEffect, useId, useRef } from "react"
import { X } from "lucide-react"

interface PanelDialogProps {
  open: boolean
  title: string
  onClose: () => void
  /** Se monta al abrir, para no conservar cambios a medias. */
  children: React.ReactNode
}

/** Ventana con título. Usa <dialog> nativo, como ConfirmDialog, para quedar por encima de las demás. */
export function PanelDialog({ open, title, onClose, children }: PanelDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // El aviso llega con retraso: si ya se volvió a abrir, no debe cerrarla
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose()
      }}
      onClick={(event) => {
        // El propio <dialog> solo recibe el clic si es fuera del contenido
        if (event.target === event.currentTarget) onClose()
      }}
      className="!m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/10 bg-[#1C1C1E] p-0 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="flex max-h-[80dvh] flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 id={titleId} className="text-lg font-semibold">
              {title}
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
          {children}
        </div>
      )}
    </dialog>
  )
}
