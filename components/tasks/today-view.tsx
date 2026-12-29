"use client"

import { useState } from "react"
import { AnimatePresence, motion, MotionConfig, useIsPresent } from "framer-motion"
import { AlertCircle, CalendarDays, Inbox, type LucideIcon, Pencil, Sun, Trash2 } from "lucide-react"
import { RecurrenceLabel } from "@/components/tasks/recurrence-label"
import { Checkbox } from "@/components/ui/checkbox"
import { END_OF_DAY, formatDue, toDateTimeLocalValue } from "@/lib/peru-time"
import { groupByDueDate } from "@/lib/today-tasks"
import type { Task } from "@/types"

// Cuántas se ven de entrada en los grupos que no urgen
const PREVIEW_COUNT = 5

interface TaskActions {
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  renderSubtaskToggle: (task: Task) => React.ReactNode
  renderSubtasks: (task: Task) => React.ReactNode
}

interface TodayViewProps extends TaskActions {
  tasks: Task[]
}

/** Qué toca ahora: lo atrasado, lo de hoy y lo que viene. */
export function TodayView({ tasks, ...actions }: TodayViewProps) {
  const now = new Date()
  const localNow = toDateTimeLocalValue(now)
  const { overdue, today, upcoming, undated } = groupByDueDate(tasks, now)

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-8">
        {overdue.length > 0 && (
          <TaskGroup title="Atrasadas" icon={AlertCircle} tone="text-red-300" tasks={overdue} now={localNow} {...actions} />
        )}
        <TaskGroup
          title="Hoy"
          icon={Sun}
          tone="text-yellow-200"
          tasks={today}
          now={localNow}
          emptyLabel={overdue.length > 0 ? "Nada más para hoy." : "No tienes nada pendiente para hoy."}
          {...actions}
        />
        {upcoming.length > 0 && (
          <TaskGroup title="Próximas" icon={CalendarDays} tone="text-blue-300" tasks={upcoming} now={localNow} collapsible {...actions} />
        )}
        {undated.length > 0 && (
          <TaskGroup title="Sin fecha" icon={Inbox} tone="text-white/60" tasks={undated} now={localNow} collapsible {...actions} />
        )}
      </div>
    </MotionConfig>
  )
}

interface TaskGroupProps extends TaskActions {
  title: string
  icon: LucideIcon
  tone: string
  tasks: Task[]
  now: string
  emptyLabel?: string
  collapsible?: boolean
}

function TaskGroup({ title, icon: Icon, tone, tasks, now, emptyLabel, collapsible, ...actions }: TaskGroupProps) {
  const [expanded, setExpanded] = useState(false)
  const canCollapse = collapsible && tasks.length > PREVIEW_COUNT
  const visible = canCollapse && !expanded ? tasks.slice(0, PREVIEW_COUNT) : tasks

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/90">
        <Icon className={`h-4 w-4 ${tone}`} />
        {title}
        {tasks.length > 0 && <span className="font-normal text-white/60">{tasks.length}</span>}
      </h3>

      <ul>
        <AnimatePresence initial={false}>
          {visible.map((task) => (
            <TodayTask key={task.id} task={task} now={now} isOverdue={title === "Atrasadas"} {...actions} />
          ))}
        </AnimatePresence>
      </ul>

      {tasks.length === 0 && emptyLabel && (
        <p className="rounded-2xl border border-dashed border-white/15 px-4 py-6 text-center text-sm text-white/60">
          {emptyLabel}
        </p>
      )}

      {canCollapse && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-1 rounded-full px-3 py-1.5 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          {expanded ? "Ver menos" : `Ver ${tasks.length - PREVIEW_COUNT} más`}
        </button>
      )}
    </section>
  )
}

interface TodayTaskProps extends TaskActions {
  task: Task
  now: string
  isOverdue: boolean
}

function TodayTask({ task, now, isOverdue, onToggle, onEdit, onDelete, renderSubtaskToggle, renderSubtasks }: TodayTaskProps) {
  // Al marcarla sale de la lista: mientras se va, se ve ya tachada
  const [wasToggled, setWasToggled] = useState(false)
  const isPresent = useIsPresent()
  const isDone = wasToggled && !isPresent

  const due = toDateTimeLocalValue(task.due_date)
  // En el grupo "Hoy" la fecha solo aporta algo si tiene hora
  const showDue = due !== "" && due !== `${now.slice(0, 10)}T${END_OF_DAY}`

  return (
    <motion.li
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.25, delay: wasToggled ? 0.5 : 0 } }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div className="pb-2">
        <div className={`glass-card p-4 ${isDone ? "task-completed" : ""}`}>
          <div className="flex items-start gap-3">
            <Checkbox
              checked={isDone}
              disabled={!isPresent}
              onCheckedChange={() => {
                setWasToggled(true)
                onToggle(task)
              }}
              aria-label={`Completar ${task.title}`}
              className="mt-0.5 h-5 w-5 rounded border-2 border-white/30 disabled:opacity-100 data-[state=checked]:border-[#FCEE8E] data-[state=checked]:bg-[#FCEE8E] data-[state=checked]:text-black"
            />

            <div className="min-w-0 flex-1">
              <p className="break-words font-medium leading-snug">
                <span data-done={isDone} className={`task-strike ${isDone ? "text-white/60" : "text-white/90"}`}>
                  {task.title}
                </span>
              </p>
              {task.description && <p className="mt-0.5 line-clamp-1 text-xs text-white/60">{task.description}</p>}

              <div className="mt-1.5 flex flex-wrap empty:hidden items-center gap-x-3 gap-y-1.5 text-xs">
                {showDue && (
                  <span className={`inline-block first-letter:uppercase ${isOverdue ? "font-medium text-red-300" : "text-white/60"}`}>
                    {isOverdue && "Venció "}
                    {formatDue(due, now)}
                  </span>
                )}
                <RecurrenceLabel task={task} />
                {task.priority === 1 && (
                  <span className="rounded border border-red-500/30 bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                    Alta
                  </span>
                )}
                {task.tags?.map((tag) => (
                  <span
                    key={tag.id}
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium text-black"
                    style={{ backgroundColor: tag.color || "#FFF59D" }}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 gap-1">
              {renderSubtaskToggle(task)}
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Editar ${task.title}`}
                title="Editar tarea"
                className="rounded-md p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task)}
                aria-label={`Eliminar ${task.title}`}
                title="Eliminar tarea"
                className="rounded-md p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-2 pl-8 empty:hidden">{renderSubtasks(task)}</div>
        </div>
      </div>
    </motion.li>
  )
}
