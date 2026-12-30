"use client"

import { useRouter } from "next/navigation"

import { TaskNotesModal } from "@/components/tasks/task-notes-modal"
import { ProductivityWidget } from "@/components/tasks/productivity-widget"
import { QuickNotesWidget } from "@/components/tasks/quick-notes-widget"
import { DailyQuote } from "@/components/tasks/daily-quote"
import { SortableTask, TaskDnd, TaskDragHandle, TaskDropZone } from "@/components/tasks/task-dnd"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { RecurrenceLabel } from "@/components/tasks/recurrence-label"
import { RecurringTasks } from "@/components/tasks/recurring-tasks"
import { SubtaskList, SubtaskToggle } from "@/components/tasks/subtasks"
import { TagForm } from "@/components/tasks/tag-form"
import { TagManager } from "@/components/tasks/tag-manager"
import { TodayView } from "@/components/tasks/today-view"
import { createSubtask, useSubtasks } from "@/hooks/use-subtasks"
import { type TagValues, useTags } from "@/hooks/use-tags"
import { useTaskStatus } from "@/hooks/use-task-status"
import { type TaskView, useTaskView } from "@/hooks/use-task-view"
import { parseTaskDate } from "@/lib/parse-task-date"
import { formatDue, toDateTimeLocalValue, toPeruISOString } from "@/lib/peru-time"
import { describeRecurrence, RECURRENCE_OPTIONS, type Recurrence } from "@/lib/recurrence"
import { planTaskMove } from "@/lib/task-order"

import { useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Plus, Calendar, ChevronDown, ChevronUp, X, Pencil, Pause, Timer, FileText, Clock, Search, Filter, LayoutGrid, List, Repeat, SlidersHorizontal, Sun, CalendarCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { createBrowserClient } from "@supabase/ssr"
import useSWR, { mutate } from "swr"
import { useRadixToast } from "@/components/ui/toast-provider"

import { Subtask, Tag, Task } from "@/types"

interface TaskListProps {
  userId: string
}

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
)

async function fetchTasks(userId: string): Promise<Task[]> {
  // Las etiquetas vienen en la misma consulta, a través de task_tags
  const { data, error } = await supabase
    .from("tasks")
    .select("*, tags(*)")
    .eq("user_id", userId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })

  if (error) {
    console.error("Error fetching tasks:", error)
    throw error // SWR conserva las tareas que ya había y reintenta
  }

  return data
}

type TabType = "descripcion" | "subtareas" | "fecha" | "etiquetas"

const FORM_TABS: { id: TabType; label: string }[] = [
  { id: "descripcion", label: "Descripción" },
  { id: "subtareas", label: "Subtareas" },
  { id: "fecha", label: "Fecha" },
  { id: "etiquetas", label: "Etiquetas" },
]

const VIEW_OPTIONS: { id: TaskView; label: string; icon: typeof Sun }[] = [
  { id: "today", label: "Hoy", icon: Sun },
  { id: "kanban", label: "Kanban", icon: LayoutGrid },
  { id: "list", label: "Lista", icon: List },
]

const EMPTY_TASK = { title: "", description: "", start_date: "", due_date: "", priority: 2, recurrence: "" as Recurrence | "" }

export function TaskList({ userId }: TaskListProps) {
  const router = useRouter();
  const [isAddingTask, setIsAddingTask] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>("descripcion")
  const [notesModalOpen, setNotesModalOpen] = useState(false)
  const [selectedTaskIdForNotes, setSelectedTaskIdForNotes] = useState<string | null>(null)

  // New state for toolbar
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useTaskView()
  
  // Filter states
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [filterPriority, setFilterPriority] = useState<number | null>(null)
  const [filterDate, setFilterDate] = useState<string | null>(null)
  const [filterTags, setFilterTags] = useState<string[]>([])
  
  const [newTask, setNewTask] = useState(EMPTY_TASK)
  const [selectedTags, setSelectedTags] = useState<Tag[]>([])
  // Subtareas de la tarea nueva: se guardan cuando la tarea ya existe
  const [newSubtasks, setNewSubtasks] = useState<Subtask[]>([])
  // Subtarea a medio escribir en el formulario: al guardar la tarea también cuenta
  const [subtaskDraft, setSubtaskDraft] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  // Se intentó guardar sin nombre: se explica junto al campo
  const [titleMissing, setTitleMissing] = useState(false)
  const titleInputRef = useRef<HTMLInputElement>(null)
  // Se pidió no usar la fecha que se detectó en el campo rápido
  const [ignoreWrittenDate, setIgnoreWrittenDate] = useState(false)
  
  // Pomodoro Timer Modal states
  const [selectedTaskIdForPomodoro, setSelectedTaskIdForPomodoro] = useState<string | null>(null)
  const [pomodoroModalOpen, setPomodoroModalOpen] = useState(false)

  // Modal states
  const [showTagModal, setShowTagModal] = useState(false)
  const [showNewTagModal, setShowNewTagModal] = useState(false)
  const [tagSearchQuery, setTagSearchQuery] = useState("")
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false)
  const [isRecurringOpen, setIsRecurringOpen] = useState(false)

  // Tarea con la lista de subtareas abierta
  const [openSubtasksId, setOpenSubtasksId] = useState<string | null>(null)

  // Editing states
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [editTask, setEditTask] = useState(EMPTY_TASK)
  const [editSelectedTags, setEditSelectedTags] = useState<Tag[]>([])
  const [editActiveTab, setEditActiveTab] = useState<TabType>("descripcion")
  const [showEditTagModal, setShowEditTagModal] = useState(false)

  // Delete confirmation
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const { showToast } = useRadixToast()

  const { data: loadedTasks, isLoading } = useSWR(
    `tasks-${userId}`,
    () => fetchTasks(userId)
  )
  const tasks = loadedTasks ?? []

  const { toggleComplete, celebrate, justCompletedId } = useTaskStatus(userId, tasks)
  const { isReady: hasSubtasks, getSubtasks, addSubtask, addDraftSubtasks, updateSubtask, removeSubtask } = useSubtasks(userId)

  const { tags: userTags, createTag } = useTags(userId)

  const processedTasks = tasks.filter(task => {
    // 1. Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description?.toLowerCase().includes(q) || false;
      if (!matchTitle && !matchDesc) return false;
    }
    
    // 2. Priority
    if (filterPriority !== null && task.priority !== filterPriority) {
      return false;
    }
    
    // 3. Tags
    if (filterTags.length > 0) {
      if (!task.tags || task.tags.length === 0) return false;
      const taskTagIds = task.tags.map(t => t.id);
      const hasAllTags = filterTags.every(id => taskTagIds.includes(id));
      if (!hasAllTags) return false;
    }
    
    // 4. Date
    if (filterDate) {
      const now = new Date();
      now.setHours(0,0,0,0);
      
      const due = task.due_date ? new Date(task.due_date) : null;
      if (due) due.setHours(0,0,0,0);
      
      if (filterDate === 'overdue') {
        if (!due || due >= now || task.status === 'done') return false;
      } else if (filterDate === 'today') {
        if (!due || due.getTime() !== now.getTime()) return false;
      } else if (filterDate === 'upcoming') {
        if (!due || due <= now) return false;
      }
    }
    
    return true;
  });

  // Default dates (in Peru timezone): starts now, due in 3 days at 23:59
  const getDefaultDates = () => {
    const now = new Date()
    const endDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
    const datePart = toDateTimeLocalValue(endDate.toISOString()).slice(0, 10)

    return {
      start_date: toDateTimeLocalValue(now.toISOString()),
      due_date: `${datePart}T23:59`
    }
  }

  // Fecha escrita en el campo rápido: "entregar informe mañana 5pm"
  const localNow = () => toDateTimeLocalValue(new Date())
  const writtenDate =
    !isAddingTask && !ignoreWrittenDate && newTask.title.trim()
      ? parseTaskDate(newTask.title, localNow())
      : null

  const getQuickDraft = (): typeof EMPTY_TASK => ({
    ...newTask,
    ...getDefaultDates(),
    ...(writtenDate && { title: writtenDate.title, due_date: writtenDate.dueDate, recurrence: writtenDate.recurrence ?? "" })
  })

  const askForTitle = () => {
    setTitleMissing(true)
    titleInputRef.current?.focus()
  }

  // Pasa del campo rápido al formulario completo, con lo que ya se haya escrito
  const handleOpenDetails = () => {
    setNewTask(getQuickDraft())
    setIgnoreWrittenDate(false)
    setTitleMissing(false)
    setIsAddingTask(true)
  }

  // Guarda la tarea nueva, tanto desde el campo rápido como desde el formulario completo
  const handleSaveTask = async () => {
    if (isSaving) return
    if (!newTask.title.trim()) {
      askForTitle()
      return
    }

    const isQuickAdd = !isAddingTask
    const draft = isQuickAdd ? getQuickDraft() : newTask

    // El campo rápido se vacía ya, para poder escribir la siguiente mientras se guarda
    if (isQuickAdd) {
      setNewTask(EMPTY_TASK)
      setIgnoreWrittenDate(false)
    }

    const handleError = (error: unknown) => {
      console.error("Error creating task:", error)
      showToast("Error ✖", "No se pudo crear la tarea. Inténtalo de nuevo.")
      // Devuelve el texto, salvo que ya se esté escribiendo otra tarea
      if (isQuickAdd) setNewTask((prev) => (prev.title ? prev : { ...prev, title: newTask.title }))
    }

    setIsSaving(true)
    try {
      const { data: maxPosData } = await supabase
        .from("tasks")
        .select("position")
        .eq("user_id", userId)
        .order("position", { ascending: false })
        .limit(1)

      const newPosition = maxPosData && maxPosData.length > 0
        ? maxPosData[0].position + 1
        : 1

      const { data: newTaskData, error } = await supabase
        .from("tasks")
        .insert({
          user_id: userId,
          title: draft.title.trim(),
          description: draft.description.trim() || null,
          start_date: draft.start_date ? toPeruISOString(draft.start_date) : null,
          due_date: draft.due_date ? toPeruISOString(draft.due_date) : null,
          priority: draft.priority,
          ...(draft.recurrence && { recurrence: draft.recurrence }),
          position: newPosition,
          status: "pending",
          progress: 0
        })
        .select()
        .single()

      if (error) {
        handleError(error)
        return
      }

      showToast(
        "Tarea creada ✔",
        draft.due_date
          ? `"${newTaskData.title}" vence ${formatDue(draft.due_date, localNow())}${
              draft.recurrence ? ` y se repite ${describeRecurrence(draft.recurrence, draft.due_date)}` : ""
            }`
          : `"${newTaskData.title}" fue agregada correctamente`
      )

      if (!isQuickAdd) {
        if (selectedTags.length > 0) {
          const { error: tagError } = await supabase
            .from("task_tags")
            .insert(selectedTags.map((tag) => ({ task_id: newTaskData.id, tag_id: tag.id })))

          if (tagError) {
            console.error("Error adding tag relations:", tagError)
          }
        }

        const lastTitle = subtaskDraft.trim()
        addDraftSubtasks(
          newTaskData.id,
          lastTitle ? [...newSubtasks, createSubtask("", lastTitle, newSubtasks)] : newSubtasks
        )

        handleCancel()
      }

      mutate(`tasks-${userId}`)
    } catch (error) {
      handleError(error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreateTag = async (values: TagValues) => {
    const { tag, error } = await createTag(values)
    if (tag) {
      if (editingTaskId) {
        setEditSelectedTags((current) => [...current, tag])
      } else {
        setSelectedTags((current) => [...current, tag])
      }
      setShowNewTagModal(false)
    }
    return error
  }

  // La tarea que se está escribiendo guarda su propia copia de las etiquetas elegidas
  const handleTagUpdated = (tag: Tag) => {
    const replace = (current: Tag[]) => current.map((t) => (t.id === tag.id ? tag : t))
    setSelectedTags(replace)
    setEditSelectedTags(replace)
  }

  const handleTagDeleted = (tagId: string) => {
    const remove = (current: Tag[]) => current.filter((t) => t.id !== tagId)
    setSelectedTags(remove)
    setEditSelectedTags(remove)
    setFilterTags((current) => current.filter((id) => id !== tagId))
  }

  const handleSelectTagFromModal = (tag: Tag) => {
    if (editingTaskId) {
      if (!editSelectedTags.find((t) => t.id === tag.id)) {
        setEditSelectedTags([...editSelectedTags, tag])
      }
      setShowEditTagModal(false)
    } else {
      if (!selectedTags.find((t) => t.id === tag.id)) {
        setSelectedTags([...selectedTags, tag])
      }
      setShowTagModal(false)
    }
    setTagSearchQuery("")
  }

  const handleRemoveTag = (tagId: string) => {
    setSelectedTags(selectedTags.filter((t) => t.id !== tagId))
  }

  const handleRemoveEditTag = (tagId: string) => {
    setEditSelectedTags(editSelectedTags.filter((t) => t.id !== tagId))
  }

  const handleCancel = () => {
    setNewTask(EMPTY_TASK)
    setTitleMissing(false)
    setSelectedTags([])
    setNewSubtasks([])
    setSubtaskDraft("")
    setActiveTab("descripcion")
    setIsAddingTask(false)
  }

  const handleStartEdit = (task: Task) => {
    setTitleMissing(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
    setEditingTaskId(task.id)
    setEditTask({
      title: task.title,
      description: task.description || "",
      start_date: toDateTimeLocalValue(task.start_date),
      due_date: toDateTimeLocalValue(task.due_date),
      priority: task.priority,
      recurrence: task.recurrence ?? ""
    })
    setEditSelectedTags(task.tags || [])
    setSubtaskDraft("")
    setEditActiveTab("descripcion")
  }

  const handleCancelEdit = () => {
    setTitleMissing(false)
    setEditingTaskId(null)
    setEditTask(EMPTY_TASK)
    setEditSelectedTags([])
    setSubtaskDraft("")
    setEditActiveTab("descripcion")
  }

  const handleSaveEdit = async () => {
    if (!editingTaskId || isSaving) return
    if (!editTask.title.trim()) {
      askForTitle()
      return
    }

    const previousRecurrence = tasks.find((task) => task.id === editingTaskId)?.recurrence ?? ""

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from("tasks")
        .update({
          title: editTask.title.trim(),
          description: editTask.description.trim() || null,
          start_date: editTask.start_date ? toPeruISOString(editTask.start_date) : null,
          due_date: editTask.due_date ? toPeruISOString(editTask.due_date) : null,
          priority: editTask.priority,
          ...(editTask.recurrence !== previousRecurrence && { recurrence: editTask.recurrence || null })
        })
        .eq("id", editingTaskId)

      if (error) {
        console.error("Error updating task:", error)
        return
      }

      // Update tag relations - first delete existing
      await supabase
        .from("task_tags")
        .delete()
        .eq("task_id", editingTaskId)

      // Then add new tags
      if (editSelectedTags.length > 0) {
        const tagRelations = editSelectedTags.map((tag) => ({
          task_id: editingTaskId,
          tag_id: tag.id
        }))

        await supabase
          .from("task_tags")
          .insert(tagRelations)
      }

      if (subtaskDraft.trim()) addSubtask(editingTaskId, subtaskDraft.trim())

      handleCancelEdit()
      mutate(`tasks-${userId}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteTask = async () => {
    if (!taskToDelete) return

    setIsDeleting(true)
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", taskToDelete.id)
    setIsDeleting(false)
    setTaskToDelete(null)

    if (error) {
      console.error("Error deleting task:", error)
      setIsRecurringOpen(false) // taparía el aviso
      showToast("Error ✖", "No se pudo eliminar la tarea.")
      return
    }

    if (editingTaskId === taskToDelete.id) handleCancelEdit()
    showToast("Tarea eliminada.", "La tarea fue eliminada correctamente.")
    mutate(`tasks-${userId}`)
  }

  // Soltar una tarea: guarda su posición y, si cambió de columna, su estado
  const handleMoveTask = async (taskId: string, groupId: string, orderedIds: string[]) => {
    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    const isDone = task.status === "done"
    const statusChange =
      groupId === "done" && !isDone
        ? { status: "done", progress: 100 }
        : groupId === "pending" && isDone
          ? { status: "pending", progress: 0 }
          : null

    const changes = new Map<string, Partial<Task>>()
    planTaskMove(tasks, taskId, orderedIds).forEach(({ id, position }) => {
      changes.set(id, { position })
    })
    if (statusChange) {
      changes.set(taskId, { ...changes.get(taskId), ...statusChange })
    }
    if (changes.size === 0) return

    if (statusChange?.status === "done") celebrate(task)

    const nextTasks = tasks
      .map((t) => ({ ...t, ...changes.get(t.id) }))
      .sort((a, b) => a.position - b.position)

    try {
      await mutate(
        `tasks-${userId}`,
        async () => {
          const results = await Promise.all(
            [...changes].map(([id, change]) =>
              supabase.from("tasks").update(change).eq("id", id)
            )
          )
          const failed = results.find((result) => result.error)
          if (failed) throw failed.error
          return nextTasks
        },
        { optimisticData: nextTasks, rollbackOnError: true }
      )
    } catch (error) {
      console.error("Error moving task:", error)
      showToast("Error ✖", "No se pudo mover la tarea.")
      mutate(`tasks-${userId}`)
    }
    // La siguiente de una tarea repetitiva llega con sus propias subtareas
    if (statusChange && task.recurrence) mutate(`subtasks-${userId}`)
  }

  const handleToggleSubtask = (task: Task, subtask: Subtask) => {
    updateSubtask(subtask, { done: !subtask.done })

    // Era el último paso: la tarea no se cierra sola, se ofrece hacerlo
    const isLastStep = !subtask.done && getSubtasks(task.id).every(({ id, done }) => done || id === subtask.id)
    if (isLastStep && task.status !== "done") {
      showToast("Todos los pasos listos", task.title, {
        action: { label: "Completar tarea", onClick: () => toggleComplete(task) },
        celebrate: true,
      })
    }
  }

  const renderSubtaskToggle = (task: Task) =>
    hasSubtasks && (
      <SubtaskToggle
        taskTitle={task.title}
        subtasks={getSubtasks(task.id)}
        isOpen={openSubtasksId === task.id}
        onClick={() => setOpenSubtasksId(openSubtasksId === task.id ? null : task.id)}
      />
    )

  const renderSubtasks = (task: Task) =>
    hasSubtasks && openSubtasksId === task.id && (
      <SubtaskList
        taskTitle={task.title}
        subtasks={getSubtasks(task.id)}
        onAdd={(title) => addSubtask(task.id, title)}
        onToggle={(subtask) => handleToggleSubtask(task, subtask)}
        onRename={(subtask, title) => updateSubtask(subtask, { title })}
        onRemove={removeSubtask}
      />
    )

  // En el formulario. Las de una tarea que ya existe se guardan al momento, como en el tablero
  const renderFormSubtasks = () => {
    const editedTask = tasks.find((task) => task.id === editingTaskId)
    const shared = { draft: subtaskDraft, onDraftChange: setSubtaskDraft }

    if (editedTask) {
      return (
        <SubtaskList
          {...shared}
          taskTitle={editedTask.title}
          subtasks={getSubtasks(editedTask.id)}
          onAdd={(title) => addSubtask(editedTask.id, title)}
          onToggle={(subtask) => handleToggleSubtask(editedTask, subtask)}
          onRename={(subtask, title) => updateSubtask(subtask, { title })}
          onRemove={removeSubtask}
        />
      )
    }

    const change = (id: string, values: Partial<Subtask>) =>
      setNewSubtasks((current) => current.map((item) => (item.id === id ? { ...item, ...values } : item)))

    return (
      <SubtaskList
        {...shared}
        taskTitle={newTask.title || "la tarea nueva"}
        subtasks={newSubtasks}
        onAdd={(title) => setNewSubtasks((current) => [...current, createSubtask("", title, current)])}
        onToggle={({ id, done }) => change(id, { done: !done })}
        onRename={({ id }, title) => change(id, { title })}
        onRemove={({ id }) => setNewSubtasks((current) => current.filter((item) => item.id !== id))}
      />
    )
  }

  const filteredTags = userTags.filter((tag) =>
    tag.name.toLowerCase().includes(tagSearchQuery.toLowerCase())
  )

  // Helper to format date for display in Peru timezone
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return ""
    const date = new Date(dateStr)
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/Lima"
    }
    return date.toLocaleString("es-PE", options)
  }

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 1: return "Alta"
      case 2: return "Media"
      case 3: return "Baja"
      default: return "Media"
    }
  }

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 1:
        return "text-red-500"
      case 2:
        return "text-yellow-400"
      case 3:
        return "text-green-500"
      default:
        return "text-yellow-400"
    }
  }

  const tasksById = new Map(tasks.map((t) => [t.id, t]))
  const toTasks = (ids: string[]) =>
    ids.map((id) => tasksById.get(id)).filter((t): t is Task => t !== undefined)
  const taskGroups: Record<string, string[]> =
    viewMode === "list"
      ? { list: processedTasks.map((t) => t.id) }
      : {
          pending: processedTasks.filter((t) => t.status !== "done").map((t) => t.id),
          done: processedTasks.filter((t) => t.status === "done").map((t) => t.id),
        }

  return (
    <div className="space-y-8">
      {/* Unified Task Form (Add/Edit) */}
      {isAddingTask || editingTaskId !== null ? (
        <div className="glass-panel p-5 shadow-xl">
          {(() => {
            const isEdit = editingTaskId !== null;
            const currentTask = isEdit ? editTask : newTask;
            const setCurrentTask = isEdit ? setEditTask : setNewTask;
            const activeTabState = isEdit ? editActiveTab : activeTab;
            const setActiveTabState = isEdit ? setEditActiveTab : setActiveTab;
            const currentSelectedTags = isEdit ? editSelectedTags : selectedTags;
            const handleRemove = isEdit ? handleRemoveEditTag : handleRemoveTag;
            const handleSave = isEdit ? handleSaveEdit : handleSaveTask;
            const handleCancelForm = isEdit ? handleCancelEdit : handleCancel;
            const setShowTag = isEdit ? setShowEditTagModal : setShowTagModal;
            const subtaskCount = editingTaskId !== null ? getSubtasks(editingTaskId).length : newSubtasks.length;
            const formTitle = isEdit ? "Editar tarea" : "Nueva tarea";

            return (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSave()
                }}
                className="space-y-5"
              >
                <h2 className="text-lg font-bold text-white">{formTitle}</h2>

                <div className="space-y-2">
                  <label htmlFor="task-title" className="block text-sm text-white/70">
                    Nombre de la tarea
                  </label>
                  <Input
                    id="task-title"
                    ref={titleInputRef}
                    autoFocus={!isEdit}
                    autoComplete="off"
                    placeholder="Ej.: Entregar el informe"
                    value={currentTask.title}
                    onChange={(e) => {
                      setTitleMissing(false)
                      setCurrentTask({ ...currentTask, title: e.target.value })
                    }}
                    aria-invalid={titleMissing}
                    aria-describedby={titleMissing ? "task-title-error" : undefined}
                    className={`h-12 md:text-base font-medium bg-white/5 text-white placeholder:text-white/40 focus-visible:ring-white/40 ${
                      titleMissing ? "border-red-400" : "border-white/20"
                    }`}
                  />
                  {titleMissing && <TitleError id="task-title-error" />}
                </div>

                <div className="flex flex-col-reverse md:flex-row items-stretch md:items-start gap-4">
                  <div className="flex-1 w-full">
                    {/* Tab Content */}
                    {activeTabState === "descripcion" && (
                      <div className="space-y-2">
                        <label htmlFor="task-description" className="block text-sm text-white/70">Descripción (opcional)</label>
                        <textarea
                          id="task-description"
                          placeholder="Añade detalles, enlaces o lo que quieras recordar..."
                          value={currentTask.description}
                          onChange={(e) => setCurrentTask({ ...currentTask, description: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm text-white placeholder:text-white/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 min-h-[100px] resize-none"
                        />
                      </div>
                    )}

                    {activeTabState === "subtareas" && (
                      <div className="space-y-2">
                        <p className="text-sm text-white/70">
                          {isEdit ? "Subtareas (se guardan al momento)" : "Subtareas (opcional)"}
                        </p>
                        <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">{renderFormSubtasks()}</div>
                      </div>
                    )}

                    {activeTabState === "fecha" && (
                      <div className="flex flex-wrap gap-4">
                        <div className="space-y-2">
                          <p className="text-sm text-white/70">Fecha de inicio:</p>
                          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded px-3 py-2">
                            <input
                              type="datetime-local"
                              value={currentTask.start_date}
                              onChange={(e) => setCurrentTask({ ...currentTask, start_date: e.target.value })}
                              className="bg-transparent border-none text-sm text-white focus:outline-none [color-scheme:dark][&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:cursor-pointer hover:[&::-webkit-calendar-picker-indicator]:opacity-100 transition-all"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-sm text-white/70">Fecha límite:</p>
                          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded px-3 py-2">
                            <input
                              type="datetime-local"
                              value={currentTask.due_date}
                              onChange={(e) => setCurrentTask({ ...currentTask, due_date: e.target.value })}
                              className="bg-transparent border-none text-sm text-white focus:outline-none [color-scheme:dark][&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:cursor-pointer hover:[&::-webkit-calendar-picker-indicator]:opacity-100 transition-all"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-sm text-white/70">Prioridad:</p>
                          <div className="relative">
                            <select
                              value={currentTask.priority}
                              onChange={(e) => setCurrentTask({ ...currentTask, priority: Number(e.target.value) })}
                              className="appearance-none bg-white/5 border border-white/10 rounded px-3 py-2 pr-8 text-sm text-white focus:outline-none focus:ring-1 focus:ring-white/30 cursor-pointer [&>option]:bg-black [&>option]:text-white"
                            >
                              <option value={1}>Alta</option>
                              <option value={2}>Media</option>
                              <option value={3}>Baja</option>
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="task-recurrence" className="block text-sm text-white/70">Se repite:</label>
                          <div className="relative">
                            <select
                              id="task-recurrence"
                              value={currentTask.recurrence}
                              onChange={(e) => setCurrentTask({ ...currentTask, recurrence: e.target.value as Recurrence | "" })}
                              className="w-full appearance-none bg-white/5 border border-white/10 rounded px-3 py-2 pr-8 text-sm text-white focus:outline-none focus:ring-1 focus:ring-white/30 cursor-pointer [&>option]:bg-black [&>option]:text-white"
                            >
                              <option value="">No se repite</option>
                              {RECURRENCE_OPTIONS.map(({ value, label }) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none" />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTabState === "etiquetas" && (
                      <div className="space-y-3">
                        <p className="text-sm text-white/70">Etiquetas</p>
                        
                        {/* Selected Tags Display */}
                        {currentSelectedTags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {currentSelectedTags.map((tag) => (
                              <span
                                key={tag.id}
                                className="text-sm px-3 py-1 rounded-full flex items-center gap-2 text-black font-medium"
                                style={{ backgroundColor: tag.color || "#4A4A4A" }}
                              >
                                {tag.name}
                                <button
                                  type="button"
                                  onClick={() => handleRemove(tag.id)}
                                  className="hover:opacity-70"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Add Tag Button */}
                        <button
                          type="button"
                          onClick={() => setShowTag(true)}
                          className="bg-white/10 hover:bg-white/20 border border-white/10 text-sm text-white px-3 py-1.5 rounded transition-colors"
                        >
                          + Añadir
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Tabs */}
                  <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto md:min-w-[130px] md:flex-col">
                    {FORM_TABS.filter(({ id }) => id !== "subtareas" || hasSubtasks).map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={activeTabState === id}
                        onClick={() => setActiveTabState(id)}
                        className={`whitespace-nowrap rounded px-4 py-2 text-left text-sm transition-colors ${
                          activeTabState === id
                            ? "bg-white/20 text-white font-medium"
                            : "bg-transparent text-white/50 hover:bg-white/10"
                        }`}
                      >
                        {label}
                        {id === "subtareas" && subtaskCount > 0 && ` (${subtaskCount})`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCancelForm}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/10"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving}
                    className="bg-[#FCEE8E] hover:bg-[#FCEE8E]/90 text-black font-medium border-none"
                  >
                    {isSaving ? "Guardando..." : "Guardar"}
                  </Button>
                </div>
              </form>
            );
          })()}
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleSaveTask()
          }}
        >
          <div
            className={`flex items-center gap-1 sm:gap-2 rounded-2xl border bg-white/[0.07] p-1.5 sm:p-2 shadow-lg transition-colors focus-within:bg-white/10 ${
              titleMissing ? "border-red-400" : "border-white/20 focus-within:border-white/50"
            }`}
          >
            <input
              ref={titleInputRef}
              type="text"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="¿Qué tienes que hacer?"
              aria-label="Nombre de la tarea nueva"
              aria-invalid={titleMissing}
              aria-describedby={titleMissing ? "quick-task-error" : "quick-task-hint"}
              value={newTask.title}
              onChange={(e) => {
                setTitleMissing(false)
                if (!e.target.value) setIgnoreWrittenDate(false)
                setNewTask({ ...newTask, title: e.target.value })
              }}
              className="min-w-0 flex-1 bg-transparent px-2 sm:px-3 py-2 text-base md:text-lg text-white placeholder:text-white/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleOpenDetails}
              aria-label="Añadir detalles"
              className="flex h-10 shrink-0 items-center gap-2 rounded-xl px-2 sm:px-3 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Detalles</span>
            </button>
            <button
              type="submit"
              aria-label="Agregar tarea"
              className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-white px-2.5 sm:px-4 text-sm font-medium text-black transition-colors hover:bg-white/90"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Agregar</span>
            </button>
          </div>
          <div className="mt-2 px-3">
            {titleMissing ? (
              <TitleError id="quick-task-error" />
            ) : writtenDate ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <p id="quick-task-hint" role="status" className="flex items-center gap-1.5 text-green-300">
                  <CalendarCheck className="h-4 w-4 shrink-0" />
                  <span>
                    Vence {formatDue(writtenDate.dueDate, localNow())}
                    {writtenDate.recurrence && ` · Se repite ${describeRecurrence(writtenDate.recurrence, writtenDate.dueDate)}`}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIgnoreWrittenDate(true)
                    titleInputRef.current?.focus()
                  }}
                  className="text-xs text-white/60 underline underline-offset-2 transition-colors hover:text-white"
                >
                  No es una fecha
                </button>
              </div>
            ) : (
              <p id="quick-task-hint" className="text-xs text-white/60">
                Vencerá en 3 días, o escribe la fecha: «informe mañana 5pm», «gym cada lunes».
              </p>
            )}
          </div>
        </form>
      )}
      {/* Toolbar Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Search & Filter */}
        <div className="flex flex-1 max-w-md items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Buscar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
            />
          </div>
          <div className="relative">
            <button 
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex items-center gap-2 px-4 py-2 border border-white/10 rounded-full text-sm transition-all shadow-sm ${isFilterOpen || filterPriority !== null || filterDate !== null || filterTags.length > 0 ? 'bg-white text-black' : 'bg-white/[0.04] hover:bg-white/[0.08] text-white'}`}
            >
              <Filter className={`w-4 h-4 ${isFilterOpen || filterPriority !== null || filterDate !== null || filterTags.length > 0 ? 'text-black' : 'text-white/70'}`} />
              Filtrar {(filterPriority !== null || filterDate !== null || filterTags.length > 0) && "•"}
            </button>
            
            {isFilterOpen && (
              <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-2 w-[calc(100vw-3rem)] sm:w-72 max-w-[20rem] sm:max-w-none bg-[#1C1C1E] border border-white/10 rounded-2xl p-4 shadow-2xl z-50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white">Filtros</h3>
                  <button onClick={() => {
                    setFilterPriority(null)
                    setFilterDate(null)
                    setFilterTags([])
                  }} className="text-xs text-white/50 hover:text-white">
                    Limpiar
                  </button>
                </div>
                
                {/* Priority */}
                <div className="space-y-2 mb-4">
                  <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Prioridad</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { val: 1, label: 'Alta', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
                      { val: 2, label: 'Media', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
                      { val: 3, label: 'Baja', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' }
                    ].map(p => (
                      <button
                        key={p.val}
                        onClick={() => setFilterPriority(filterPriority === p.val ? null : p.val)}
                        className={`flex-1 py-1.5 text-xs rounded-full border transition-all ${filterPriority === p.val ? p.color : 'border-white/10 text-white/70 hover:bg-white/5'}`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dates */}
                <div className="space-y-2 mb-4">
                  <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Fecha</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { val: 'overdue', label: 'Vencidas' },
                      { val: 'today', label: 'Hoy' },
                      { val: 'upcoming', label: 'Próximas' }
                    ].map(d => (
                      <button
                        key={d.val}
                        onClick={() => setFilterDate(filterDate === d.val ? null : d.val)}
                        className={`py-1.5 text-xs rounded-md border transition-all ${filterDate === d.val ? 'bg-white/10 border-white/30 text-white' : 'border-white/10 text-white/70 hover:bg-white/5'}`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Etiquetas</p>
                    <button
                      type="button"
                      onClick={() => setIsTagManagerOpen(true)}
                      className="text-xs text-white/60 underline underline-offset-2 transition-colors hover:text-white"
                    >
                      Administrar
                    </button>
                  </div>
                  {userTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-1">
                      {userTags.map((tag: Tag) => {
                        const isSelected = filterTags.includes(tag.id)
                        return (
                          <button
                            key={tag.id}
                            onClick={() => setFilterTags(prev => isSelected ? prev.filter(id => id !== tag.id) : [...prev, tag.id])}
                            className={`px-3 py-1 text-xs rounded-full border transition-all flex items-center gap-1.5 ${isSelected ? 'border-white/30 bg-white/10 text-white' : 'border-white/10 text-white/70 hover:bg-white/5'}`}
                          >
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.color || '#888' }} />
                            {tag.name}
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-white/50">Aún no tienes etiquetas.</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsRecurringOpen(true)}
                  className="mt-4 flex w-full items-center gap-2 border-t border-white/10 pt-3 text-sm text-white/70 transition-colors hover:text-white"
                >
                  <Repeat className="h-4 w-4" />
                  Tareas que se repiten
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: View Selector */}
        <div className="flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-full p-1 shadow-sm">
          {VIEW_OPTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={viewMode === id}
              onClick={() => setViewMode(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 px-2 py-1.5 sm:gap-2 sm:px-4 rounded-full text-sm font-medium transition-all ${
                viewMode === id ? "bg-white text-black shadow-sm" : "text-white/70 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks Section */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white/50 tracking-widest uppercase">
          TUS TAREAS
        </h2>

        {/* Tasks List or Empty State */}
        {isLoading ? (
          <div className="glass-panel p-8 text-center">
            <p className="text-white/70">Cargando tareas...</p>
          </div>
        ) : tasks.length === 0 && !isAddingTask ? (
          <div className="glass-panel p-8 text-center">
            <p className="text-white/70 drop-shadow-md">
              Aún no tienes tareas. Escribe la primera arriba y pulsa Enter.
            </p>
          </div>
        ) : processedTasks.length === 0 ? (
          <div className="glass-panel p-8 text-center">
            <p className="text-white/70 drop-shadow-md">
              No se encontraron tareas que coincidan con los filtros.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            <div className="lg:col-span-2">
              {viewMode === "today" ? (
                <TodayView
                  tasks={processedTasks}
                  onToggle={toggleComplete}
                  onEdit={handleStartEdit}
                  onDelete={setTaskToDelete}
                  renderSubtaskToggle={renderSubtaskToggle}
                  renderSubtasks={renderSubtasks}
                />
              ) : (
              <TaskDnd
                key={viewMode}
                groups={taskGroups}
                getTitle={(id) => tasksById.get(id)?.title ?? ""}
                onMove={handleMoveTask}
              >
              {(groups) => "list" in groups ? (
                <TaskDropZone id="list" taskIds={groups.list} className="flex flex-col gap-2">
            {toTasks(groups.list).map(task => (
              <SortableTask key={task.id} id={task.id} className={`glass-card p-4 group shadow-sm hover:shadow-md ${task.id === justCompletedId ? "task-completed" : ""}`}>
                {/* En el celular el nombre ocupa todo el ancho y las acciones van abajo, junto a los datos */}
                <div className="relative flex items-center justify-between">
                  <div className="flex min-w-0 items-start gap-3 flex-1 sm:items-center sm:gap-4">
                    {/* En el celular se arrastra manteniendo pulsada la tarjeta */}
                    <div className="hidden sm:flex">
                      <TaskDragHandle title={task.title} />
                    </div>
                    <Checkbox
                      checked={task.status === "done"}
                      onCheckedChange={() => toggleComplete(task)}
                      className="h-5 w-5 rounded border-2 border-white/20 data-[state=checked]:bg-[#FCEE8E] data-[state=checked]:border-[#FCEE8E] data-[state=checked]:text-black mt-0.5 sm:mt-0"
                    />
                    <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                      <div className="flex min-w-0 flex-col gap-0.5 flex-1 break-words">
                        <h3 className={`font-medium ${task.status === "done" ? "line-through text-white/40" : "text-white/90"}`}>
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className={`text-xs ${task.status === "done" ? "text-white/20" : "text-white/50"} line-clamp-1`}>
                            {task.description}
                          </p>
                        )}
                      </div>
                    
                      <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1 pr-20 sm:shrink-0 sm:gap-x-3 sm:pr-0">
                        <div className="hidden sm:flex sm:empty:hidden">{renderSubtaskToggle(task)}</div>
                        {task.priority && (
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border ${
                            task.priority === 1 ? "bg-red-500/20 text-red-400 border-red-500/30" : 
                            task.priority === 2 ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" : 
                            "bg-blue-500/20 text-blue-400 border-blue-500/30"
                          }`}>
                            {task.priority === 1 ? "Alta" : task.priority === 2 ? "Media" : "Baja"}
                          </span>
                        )}
                      
                        {task.due_date && (
                          <span className="text-xs text-white/50 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(task.due_date).toLocaleDateString()}
                          </span>
                        )}
                        <RecurrenceLabel task={task} />
                      
                        {task.tags && task.tags.length > 0 && (
                          <div className="flex items-center gap-1">
                            {task.tags.map(t => (
                              <span key={t.id} className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color || '#888' }} title={t.name} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                
                  <div className="absolute -right-2 bottom-0 flex shrink-0 items-center sm:static sm:gap-2 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:hover)]:opacity-0">
                     <div className="flex sm:hidden">{renderSubtaskToggle(task)}</div>
                     <button type="button" aria-label={`Editar ${task.title}`} onClick={() => handleStartEdit(task)} className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-colors">
                       <Pencil className="w-4 h-4" />
                     </button>
                     <button type="button" aria-label={`Eliminar ${task.title}`} onClick={() => setTaskToDelete(task)} className="p-2 text-white/50 hover:text-red-400 hover:bg-white/10 rounded-full transition-colors">
                       <X className="w-4 h-4" />
                     </button>
                  </div>
                </div>
                <div className="mt-3 border-t border-white/10 pt-2 empty:hidden sm:pl-9">{renderSubtasks(task)}</div>
              </SortableTask>
            ))}
                </TaskDropZone>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {[
              { id: "pending", title: "Pendientes", dot: "bg-blue-400", empty: "Arrastra aquí una tarea para volver a dejarla pendiente", items: toTasks(groups.pending) },
              { id: "done", title: "Completadas", dot: "bg-green-400", empty: "Arrastra aquí una tarea para completarla", items: toTasks(groups.done) }
            ].map(col => (
              <div key={col.id} className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-white/90 bg-white/10 px-4 py-2 rounded-full inline-flex items-center gap-2 backdrop-blur-sm border border-white/5 shadow-sm">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`}></span>
                    {col.title}
                  </h3>
                  <span className="text-xs text-white/70 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">{col.items.length}</span>
                </div>
                
                <TaskDropZone id={col.id} taskIds={groups[col.id]} emptyLabel={col.empty} className="space-y-4">
                  {col.items.map((task) => (
                    <SortableTask key={task.id} id={task.id} className={`glass-card flex flex-col p-5 group shadow-lg ${task.id === justCompletedId ? "task-completed" : ""}`}>
                      {/* Task Header */}
                      <div className="flex items-start gap-3 mb-3">
                        <Checkbox
                          checked={task.status === "done"}
                          onCheckedChange={() => toggleComplete(task)}
                          className="h-5 w-5 rounded border-2 border-white/20 data-[state=checked]:bg-[#FCEE8E] data-[state=checked]:border-[#FCEE8E] data-[state=checked]:text-black mt-0.5"
                        />
                        <div className="flex-1">
                          <h3 className={`font-semibold leading-snug transition-colors ${task.status === "done" ? "line-through text-white/40" : "text-white/90"}`}>
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className={`text-[13px] mt-1.5 ${task.status === "done" ? "text-white/30" : "text-white/60"} line-clamp-2 leading-relaxed`}>
                              {task.description}
                            </p>
                          )}
                        </div>
                        <TaskDragHandle title={task.title} />
                      </div>

                      {/* Task Meta (Date, Tags) */}
                      <div className="pl-8 space-y-2 mb-4">
                        {(task.due_date || task.start_date) && (
                          <div className="flex items-center gap-2 text-xs text-white/50">
                            <Calendar className="w-3.5 h-3.5" />
                            {task.due_date ? formatDate(task.due_date) : formatDate(task.start_date)}
                          </div>
                        )}
                        {task.recurrence && <div><RecurrenceLabel task={task} /></div>}
                        
                        <div className="flex flex-wrap gap-2 items-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            task.priority === 1
                              ? "bg-red-500/20 text-red-300 border border-red-500/30"
                              : task.priority === 2
                              ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30"
                              : "bg-green-500/20 text-green-300 border border-green-500/30"
                          }`}>
                            {getPriorityLabel(task.priority)}
                          </span>
                          
                          {task.tags && task.tags.map(tag => (
                            <span
                              key={tag.id}
                              className="text-[10px] px-2 py-0.5 rounded-full font-medium text-black"
                              style={{ backgroundColor: tag.color || "#FFF59D" }}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mb-4 pl-8 empty:hidden">{renderSubtasks(task)}</div>

                      {/* Task Toolbar */}
                      <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between pl-8 gap-2">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(task)}
                            className="p-1.5 rounded-md hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                            title="Editar tarea"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/pomodoro/${task.id}`)}
                            className="p-1.5 rounded-md hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                            title="Pomodoro"
                          >
                            <Timer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTaskIdForNotes(task.id)
                              setNotesModalOpen(true)
                            }}
                            className="p-1.5 rounded-md hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                            title="Notas"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/cronometro/${task.id}`)}
                            className="p-1.5 rounded-md hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                            title="Cronómetro"
                          >
                            <Clock className="w-4 h-4" />
                          </button>
                          {renderSubtaskToggle(task)}
                        </div>
                        <button
                          type="button"
                          onClick={() => setTaskToDelete(task)}
                          className="p-1.5 rounded-md hover:bg-red-500/20 text-white/50 hover:text-red-400 transition-colors"
                          title="Eliminar tarea"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-trash-icon lucide-trash"><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </SortableTask>
                  ))}
                </TaskDropZone>
              </div>
                ))}
              </div>
            )}
              </TaskDnd>
              )}
            </div>
            
            {/* Productivity Widget and Extras as 3rd Column */}
            <div className="hidden lg:flex flex-col space-y-6 h-full">
              <ProductivityWidget tasks={processedTasks} />
              <QuickNotesWidget />
              <DailyQuote />
            </div>
          </div>
        )}
      </div>

      {/* Tag Selection Modal. Va en <body>: el desenfoque del panel descoloca lo que es "fixed" dentro de él */}
      {(showTagModal || showEditTagModal) && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-panel p-5 w-full max-w-md mx-4 space-y-4">
            <h3 className="text-lg font-semibold text-white drop-shadow-md">Etiqueta</h3>
            
            <Input
              placeholder="Buscar etiqueta"
              value={tagSearchQuery}
              onChange={(e) => setTagSearchQuery(e.target.value)}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus-visible:ring-1 focus-visible:ring-white/30"
            />

            {/* Tags List */}
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {filteredTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleSelectTagFromModal(tag)}
                  className="w-full text-left px-4 py-2 rounded-lg drop-shadow-sm text-black font-medium transition-opacity hover:opacity-80"
                  style={{ backgroundColor: tag.color || "#4A4A4A" }}
                >
                  {tag.name}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowNewTagModal(true)}
                className="text-white hover:text-white/80 transition-colors text-sm font-medium"
              >
                + Nueva etiqueta
              </button>
              <button
                type="button"
                onClick={() => setIsTagManagerOpen(true)}
                className="text-sm text-white/60 underline underline-offset-2 transition-colors hover:text-white"
              >
                Administrar
              </button>
            </div>

            {/* Close button */}
            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowTagModal(false)
                  setShowEditTagModal(false)
                  setTagSearchQuery("")
                }}
                className="bg-white/10 hover:bg-white/20 border border-white/10 text-white"
              >
                Cerrar
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* New Tag Modal */}
      {showNewTagModal && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="glass-panel p-5 w-full max-w-md mx-4 space-y-4">
            <h3 className="text-lg font-semibold text-white">Nueva etiqueta</h3>
            <TagForm onSave={handleCreateTag} onCancel={() => setShowNewTagModal(false)} />
          </div>
        </div>,
        document.body
      )}

      <TagManager
        userId={userId}
        tasks={loadedTasks}
        open={isTagManagerOpen}
        onClose={() => setIsTagManagerOpen(false)}
        onUpdated={handleTagUpdated}
        onDeleted={handleTagDeleted}
      />

      <RecurringTasks
        userId={userId}
        tasks={loadedTasks}
        open={isRecurringOpen}
        onClose={() => setIsRecurringOpen(false)}
        onChanged={(taskId, recurrence) => {
          // Si justo se está editando, que al guardar no vuelva la repetición anterior
          if (taskId === editingTaskId) setEditTask((current) => ({ ...current, recurrence: recurrence ?? "" }))
        }}
        onDelete={setTaskToDelete}
      />

      {selectedTaskIdForNotes && (
        <TaskNotesModal
          taskId={selectedTaskIdForNotes}
          userId={userId}
          isOpen={notesModalOpen}
          onClose={() => {
            setNotesModalOpen(false)
            setSelectedTaskIdForNotes(null)
          }}
        />
      )}

      <ConfirmDialog
        open={taskToDelete !== null}
        title={`¿Eliminar "${taskToDelete?.title ?? ""}"?`}
        description={`${
          // Si ya está completada, la siguiente existe y se sigue repitiendo
          taskToDelete?.recurrence && taskToDelete.status !== "done"
            ? `Se repite ${describeRecurrence(taskToDelete.recurrence, toDateTimeLocalValue(taskToDelete.due_date))}: también dejará de repetirse. `
            : ""
        }Se borrarán sus subtareas, notas y recordatorios. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
        onConfirm={handleDeleteTask}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  )
}

function TitleError({ id }: { id: string }) {
  return (
    <p id={id} role="alert" className="text-sm text-red-400">
      Escribe primero el nombre de la tarea.
    </p>
  )
}
