import useSWR, { useSWRConfig } from "swr"
import { createClient } from "@/lib/supabase/client"
import type { Tag, Task } from "@/types"

export type TagValues = { name: string; color: string }

const NO_TAGS: Tag[] = []
const DUPLICATE_NAME = "Ya tienes una etiqueta con ese nombre."
const UNIQUE_VIOLATION = "23505"

const normalize = (name: string) => name.trim().toLocaleLowerCase("es")

async function fetchTags(userId: string): Promise<Tag[]> {
  const { data, error } = await createClient()
    .from("tags")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true })

  if (error) {
    console.error("Error fetching tags:", error)
    throw error // SWR conserva las que ya había y reintenta
  }
  return data
}

/** Etiquetas del usuario. Los errores se devuelven como texto para mostrarlos junto al campo. */
export function useTags(userId: string) {
  const { mutate: mutateKey } = useSWRConfig()
  const { data, error, mutate } = useSWR(`tags-${userId}`, () => fetchTags(userId))
  const tags = data ?? NO_TAGS

  const isNameTaken = (name: string, exceptId?: string) =>
    tags.some((tag) => tag.id !== exceptId && normalize(tag.name) === normalize(name))

  // Las tareas llevan dentro una copia de sus etiquetas
  const updateTasks = (change: (tags: Tag[]) => Tag[]) =>
    mutateKey<Task[]>(`tasks-${userId}`, (tasks) =>
      tasks?.map((task) => (task.tags ? { ...task, tags: change(task.tags) } : task))
    )

  const createTag = async ({ name, color }: TagValues): Promise<{ tag?: Tag; error?: string }> => {
    if (isNameTaken(name)) return { error: DUPLICATE_NAME }

    const { data: tag, error } = await createClient()
      .from("tags")
      .insert({ user_id: userId, name: name.trim(), color })
      .select()
      .single()

    if (error) {
      console.error("Error creating tag:", error)
      return { error: error.code === UNIQUE_VIOLATION ? DUPLICATE_NAME : "No se pudo crear la etiqueta. Inténtalo de nuevo." }
    }

    mutate()
    return { tag }
  }

  const updateTag = async (current: Tag, { name, color }: TagValues): Promise<{ tag?: Tag; error?: string }> => {
    const nameChanged = name.trim() !== current.name
    if (nameChanged && isNameTaken(name, current.id)) return { error: DUPLICATE_NAME }

    const { data: tag, error } = await createClient()
      .from("tags")
      .update({ name: name.trim(), color })
      .eq("id", current.id)
      .select()
      .single()

    if (error) {
      console.error("Error updating tag:", error)
      return { error: error.code === UNIQUE_VIOLATION ? DUPLICATE_NAME : "No se pudo guardar la etiqueta. Inténtalo de nuevo." }
    }

    mutate((items) => items?.map((item) => (item.id === current.id ? tag : item)))
    updateTasks((items) => items.map((item) => (item.id === current.id ? tag : item)))
    return { tag }
  }

  /** La base de datos la quita también de sus tareas. */
  const deleteTag = async (tagId: string): Promise<{ error?: string }> => {
    const { error } = await createClient().from("tags").delete().eq("id", tagId)

    if (error) {
      console.error("Error deleting tag:", error)
      return { error: "No se pudo eliminar la etiqueta. Inténtalo de nuevo." }
    }

    mutate((items) => items?.filter((item) => item.id !== tagId))
    updateTasks((items) => items.filter((item) => item.id !== tagId))
    return {}
  }

  return {
    tags,
    /** Falso mientras cargan o si no se pudieron leer. */
    isReady: data !== undefined,
    hasError: error !== undefined && data === undefined,
    createTag,
    updateTag,
    deleteTag,
  }
}
