"use client"

import { useCallback, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"

/**
 * Tiempo de enfoque de una tarea. Cada vez que se guarda suma los minutos al total
 * de la tarea y registra la sesión con su fecha, para las estadísticas.
 */
export function useFocusTime(
  taskId: string,
  kind: "pomodoro" | "cronometro",
  initialMinutes: number | null
) {
  const total = useRef(initialMinutes ?? 0)
  const [totalFocusTime, setTotalFocusTime] = useState(initialMinutes ?? 0)

  const saveFocusTime = useCallback(async (minutes: number) => {
    if (minutes <= 0) return
    total.current += minutes
    setTotalFocusTime(total.current)

    // Son independientes: si una falla, la otra se guarda igual.
    const supabase = createClient()
    const [task, session] = await Promise.all([
      supabase.from("tasks").update({ total_focus_time: total.current }).eq("id", taskId),
      supabase.from("focus_sessions").insert({ task_id: taskId, kind, minutes }),
    ])

    if (task.error) console.error("Error saving focus time:", task.error)
    if (session.error) console.error("Error saving focus session:", session.error)
  }, [taskId, kind])

  return { totalFocusTime, saveFocusTime }
}
