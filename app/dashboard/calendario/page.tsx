import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import CalendarClient from "@/components/calendar/calendar-client"

async function CalendarContent() {
  const supabase = await createClient()

  // getClaims comprueba la firma de la sesión sin preguntar a Supabase en cada visita
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims.sub

  if (!userId) {
    redirect("/auth/login")
  }

  // Las tres consultas salen a la vez: se espera solo lo que tarde la más lenta
  const [{ data: profile }, { data: tasks }, { data: reminders }] = await Promise.all([
    supabase.from("profiles").select("onboarding_completed").eq("id", userId).single(),
    supabase
      .from("tasks")
      .select("id, title, due_date, priority, status, description")
      .eq("user_id", userId)
      .neq("status", "done")
      .not("due_date", "is", null),
    supabase.from("reminders").select("*").eq("user_id", userId),
  ])

  if (!profile || !profile.onboarding_completed) {
    redirect("/onboarding")
  }

  return <CalendarClient userId={userId} tasks={tasks ?? []} initialReminders={reminders ?? []} />
}

function CalendarSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 w-full max-w-[1600px] mx-auto p-4">
      <div className="glass-panel min-h-[600px] animate-pulse" />
      <div className="glass-panel hidden lg:block animate-pulse" />
    </div>
  )
}

export default function CalendarioPage() {
  return (
    <div className="w-full">
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 space-y-6">
        <div className="pt-8 px-4">
          <h1 className="text-3xl font-bold drop-shadow-lg text-white">Calendario</h1>
          <p className="text-white/70 drop-shadow-lg">
            Visualiza tus tareas según su fecha límite y añade recordatorios.
          </p>
        </div>

        <Suspense fallback={<CalendarSkeleton />}>
          <CalendarContent />
        </Suspense>
      </div>
    </div>
  )
}
