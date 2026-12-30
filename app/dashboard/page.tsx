import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Suspense } from "react"
import { TaskList } from "@/components/tasks/task-list"
import { WelcomeHeader } from "@/components/dashboard/welcome-header"

// Se decide en el servidor para que el navegador empiece con la misma bienvenida
function getVisit() {
  return {
    initialMinute: Math.floor(Date.now() / 60_000),
    seed: Math.floor(Math.random() * 1000),
  }
}

async function DashboardContent() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()
  
  if (!profile || !profile.onboarding_completed) {
    redirect("/onboarding")
  }

  const firstName = profile.full_name?.split(" ")[0] || "Usuario"

  return (
    <div className="min-h-[calc(100vh-4rem)] p-4 md:p-6 lg:p-8">
      <div className="max-w-[1400px] mx-auto glass-panel p-4 sm:p-6 md:p-8 min-h-[85vh] space-y-8">
        <WelcomeHeader firstName={firstName} {...getVisit()} />
        <TaskList userId={user.id} />
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[calc(100vh-4rem)] p-4 md:p-6 lg:p-8">
        <div className="min-h-[85vh] max-w-[1400px] mx-auto glass-panel flex items-center justify-center text-white/70">
          Cargando...
        </div>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  )
}
