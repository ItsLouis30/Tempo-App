"use client"

import { createContext, useContext, useId, useState } from "react"
import { createPortal } from "react-dom"
import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"

/** Ids de las tareas de cada columna, en orden. */
export type TaskGroups = Record<string, string[]>

interface TaskDndProps {
  groups: TaskGroups
  getTitle: (taskId: string) => string
  onMove: (taskId: string, groupId: string, orderedIds: string[]) => void
  children: (groups: TaskGroups) => React.ReactNode
}

const findGroup = (groups: TaskGroups, id: string) =>
  id in groups ? id : Object.keys(groups).find((key) => groups[key].includes(id))

/** Pasa la tarea a la columna sobre la que está; null si sigue en la misma. */
function moveToOtherGroup(
  groups: TaskGroups,
  { active, over }: Pick<DragOverEvent, "active" | "over">
): TaskGroups | null {
  if (!over) return null
  const id = String(active.id)
  const overId = String(over.id)
  const from = findGroup(groups, id)
  const to = findGroup(groups, overId)
  if (!from || !to || from === to) return null

  const target = groups[to]
  let index = target.length
  if (overId !== to) {
    const activeTop = active.rect.current.translated?.top ?? 0
    const isBelow = activeTop > over.rect.top + over.rect.height / 2
    index = target.indexOf(overId) + (isBelow ? 1 : 0)
  }
  return {
    ...groups,
    [from]: groups[from].filter((taskId) => taskId !== id),
    [to]: [...target.slice(0, index), id, ...target.slice(index)],
  }
}

export function TaskDnd({ groups, getTitle, onMove, children }: TaskDndProps) {
  const contextId = useId()
  const [activeId, setActiveId] = useState<string | null>(null)
  // Orden provisional mientras se arrastra
  const [dragGroups, setDragGroups] = useState<TaskGroups | null>(null)
  const current = dragGroups ?? groups

  const sensors = useSensors(
    // Con ratón hay que mover un poco, para no interferir con los clics
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    // En táctil hay que mantener pulsado, para no interferir con el scroll
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Lo que hay bajo el puntero; si no es una tarea (hueco, borde o teclado), la más
  // cercana. Las columnas solo cuentan como destino cuando están vacías.
  const collisionDetection: CollisionDetection = (args) => {
    const hits = pointerWithin(args)
    const task = hits.find((hit) => !(hit.id in current))
    if (task) return [task]

    const hoveredGroup = hits.length > 0 ? String(hits[0].id) : null
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter(({ id }) => {
        const key = String(id)
        const isTarget = !(key in current) || current[key].length === 0
        return isTarget && (!hoveredGroup || findGroup(current, key) === hoveredGroup)
      }),
    })
  }

  const handleDragOver = (event: DragOverEvent) => {
    const next = moveToOtherGroup(current, event)
    if (next) setDragGroups(next)
  }

  const finish = () => {
    setActiveId(null)
    setDragGroups(null)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const id = String(active.id)
    // Si se suelta muy rápido, el cambio de columna puede no haberse aplicado aún
    const moved = moveToOtherGroup(current, { active, over })
    const latest = moved ?? current
    const group = findGroup(latest, id)
    if (over && group) {
      const ids = latest[group]
      const overIndex = ids.indexOf(String(over.id))
      const ordered = moved || overIndex === -1 ? ids : arrayMove(ids, ids.indexOf(id), overIndex)
      const original = groups[group] ?? []
      const changed =
        ordered.length !== original.length || ordered.some((taskId, i) => taskId !== original[i])
      if (changed) onMove(id, group, ordered)
    }
    finish()
  }

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={({ active }) => {
        setActiveId(String(active.id))
        setDragGroups(groups)
      }}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={finish}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Pulsa Espacio para levantar la tarea, usa las flechas para moverla, Espacio para soltarla y Escape para cancelar.",
        },
        announcements: {
          onDragStart: ({ active }) => `Moviendo ${getTitle(String(active.id))}`,
          onDragOver: () => undefined,
          onDragEnd: ({ active }) => `${getTitle(String(active.id))} colocada`,
          onDragCancel: () => "Movimiento cancelado",
        },
      }}
    >
      {children(current)}
      {/* En body: dentro del panel, su filtro CSS descolocaría la tarjeta */}
      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay dropAnimation={null}>
            {activeId && (
              <div className="glass-card flex cursor-grabbing items-center gap-3 !border-white/30 !bg-[#2a2a2e] p-4 shadow-2xl">
                <GripVertical className="h-4 w-4 shrink-0 text-white/40" />
                <span className="line-clamp-2 font-semibold text-white/90">
                  {getTitle(activeId)}
                </span>
              </div>
            )}
          </DragOverlay>,
          document.body
        )}
    </DndContext>
  )
}

interface TaskDropZoneProps {
  id: string
  taskIds: string[]
  emptyLabel?: string
  className?: string
  children: React.ReactNode
}

export function TaskDropZone({ id, taskIds, emptyLabel, className, children }: TaskDropZoneProps) {
  const { setNodeRef } = useDroppable({ id })
  return (
    <SortableContext id={id} items={taskIds} strategy={verticalListSortingStrategy}>
      <div ref={setNodeRef} className={className}>
        {children}
        {taskIds.length === 0 && emptyLabel && (
          <p className="rounded-2xl border border-dashed border-white/15 px-4 py-10 text-center text-sm text-white/40">
            {emptyLabel}
          </p>
        )}
      </div>
    </SortableContext>
  )
}

const DragHandleContext = createContext<Pick<
  ReturnType<typeof useSortable>,
  "attributes" | "setActivatorNodeRef"
> | null>(null)

/** Tarjeta arrastrable. Con ratón o dedo se coge por cualquier parte. */
export function SortableTask({
  id,
  className = "",
  children,
}: {
  id: string
  className?: string
  children: React.ReactNode
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  return (
    <DragHandleContext.Provider value={{ attributes, setActivatorNodeRef }}>
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        className={`cursor-grab touch-manipulation select-none ${isDragging ? "opacity-30" : ""} ${className}`}
        {...listeners}
      >
        {children}
      </div>
    </DragHandleContext.Provider>
  )
}

/** Indica que se puede arrastrar y permite hacerlo con el teclado. */
export function TaskDragHandle({ title }: { title: string }) {
  const handle = useContext(DragHandleContext)
  if (!handle) return null
  return (
    <button
      type="button"
      ref={handle.setActivatorNodeRef}
      {...handle.attributes}
      aria-label={`Mover ${title}`}
      title="Arrastra para mover"
      className="shrink-0 cursor-grab rounded p-0.5 text-white/30 transition-colors hover:text-white/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
    >
      <GripVertical className="h-4 w-4" />
    </button>
  )
}
