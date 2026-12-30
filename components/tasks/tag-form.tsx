"use client"

import { useId, useState } from "react"
import type { TagValues } from "@/hooks/use-tags"
import type { Tag } from "@/types"

const TAG_COLORS = [
  { name: "Coral", value: "#F28B82" },
  { name: "Menta", value: "#A8E6CF" },
  { name: "Amarillo", value: "#FFF59D" },
  { name: "Lavanda", value: "#D7AEFB" },
  { name: "Celeste", value: "#A7C7E7" },
]

interface TagFormProps {
  /** La etiqueta que se edita; sin ella, el formulario crea una nueva. */
  tag?: Tag
  /** Devuelve el mensaje de error, si lo hubo. */
  onSave: (values: TagValues) => Promise<string | undefined>
  onCancel: () => void
}

export function TagForm({ tag, onSave, onCancel }: TagFormProps) {
  const id = useId()
  const [name, setName] = useState(tag?.name ?? "")
  const [color, setColor] = useState(tag?.color ?? TAG_COLORS[0].value)
  const [error, setError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim() || isSaving) return

    setIsSaving(true)
    setError(await onSave({ name, color }))
    setIsSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor={`${id}-name`} className="block text-xs text-white/60">
          Nombre
        </label>
        <input
          id={`${id}-name`}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError(undefined)
          }}
          autoFocus
          autoComplete="off"
          maxLength={40}
          aria-invalid={error !== undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-10 w-full rounded-md border bg-white/5 px-3 text-base text-white focus:outline-none focus:ring-1 focus:ring-white/30 md:text-sm ${
            error ? "border-red-400" : "border-white/10"
          }`}
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
      </div>

      <div role="group" aria-label="Color" className="flex flex-wrap gap-3">
        {TAG_COLORS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setColor(option.value)}
            aria-label={option.name}
            aria-pressed={color === option.value}
            title={option.name}
            className={`h-8 w-10 rounded-lg transition-all ${
              color === option.value ? "ring-2 ring-white ring-offset-2 ring-offset-[#1C1C1E]" : ""
            }`}
            style={{ backgroundColor: option.value }}
          />
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!name.trim() || isSaving}
          className="rounded-full bg-[#FCEE8E] px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-[#FCEE8E]/90 disabled:opacity-50"
        >
          {isSaving ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  )
}
