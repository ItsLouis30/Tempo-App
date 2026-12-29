import type { Recurrence } from "@/lib/recurrence"

export interface Tag {
  id: string
  name: string
  color: string | null
  user_id: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  due_date: string | null
  start_date: string | null
  status: string
  priority: number
  position: number
  user_id: string
  created_at: string
  tags?: Tag[]
  progress?: number
  recurrence?: Recurrence | null
}

export interface Subtask {
  id: string
  task_id: string
  title: string
  done: boolean
  position: number
}

// Datos públicos de un tablero compartido (get_shared_board_data)
export type SharedTask = Pick<
  Task,
  "id" | "title" | "description" | "status" | "priority" | "start_date" | "due_date"
>

export type SharedTag = Pick<Tag, "id" | "name" | "color">

export interface SharedTaskTag {
  task_id: string
  tag_id: string
}

export interface SharedBoardData {
  profile: { full_name: string | null; theme: string | null } | null
  tasks: SharedTask[]
  tags: SharedTag[]
  task_tags: SharedTaskTag[]
}
