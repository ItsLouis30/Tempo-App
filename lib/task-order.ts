interface Positioned {
  id: string
  position: number
}

/**
 * Calcula qué posiciones guardar al soltar una tarea.
 *
 * `tasks` son todas las tareas ordenadas y `visibleIds` el orden que ve el usuario
 * en la columna de destino, con la tarea ya colocada (puede faltar alguna por los
 * filtros). Normalmente cambia una sola tarea: se le da un valor intermedio. Solo
 * si ya no cabe ninguno (posiciones repetidas) se renumera la lista.
 */
export function planTaskMove(
  tasks: Positioned[],
  movedId: string,
  visibleIds: string[]
): Positioned[] {
  const rest = tasks.filter((t) => t.id !== movedId)
  const visibleIndex = visibleIds.indexOf(movedId)
  if (visibleIndex === -1) return []

  // Justo después de la anterior visible o, si queda la primera, justo antes de la siguiente
  const previousIndex = rest.findIndex((t) => t.id === visibleIds[visibleIndex - 1])
  const nextIndex = rest.findIndex((t) => t.id === visibleIds[visibleIndex + 1])
  const insertAt = previousIndex !== -1 ? previousIndex + 1 : nextIndex
  if (insertAt === -1) return [] // sola en su columna: su posición no importa

  const before = rest[insertAt - 1]?.position
  const after = rest[insertAt]?.position

  let position: number
  if (before === undefined) position = after - 1
  else if (after === undefined) position = before + 1
  else position = (before + after) / 2

  const fits =
    (before === undefined || position > before) && (after === undefined || position < after)
  if (fits) return [{ id: movedId, position }]

  const current = new Map(tasks.map((t) => [t.id, t.position]))
  const orderedIds = rest.map((t) => t.id)
  orderedIds.splice(insertAt, 0, movedId)
  return orderedIds
    .map((id, index) => ({ id, position: index + 1 }))
    .filter(({ id, position }) => current.get(id) !== position)
}
