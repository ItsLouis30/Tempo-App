import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { FocusStatsView, FocusStatsSkeleton } from "@/components/stats/focus-stats-view"

async function StatsContent() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("onboarding_completed").eq("id", user.id).single()

  if (!profile || !profile.onboarding_completed) {
    redirect("/onboarding")
  }

  return <FocusStatsView userId={user.id} />
}

export default function EstadisticasPage() {
  return (
    <div className="w-full">
      <div className="max-w-[1100px] mx-auto px-4 md:px-6 pb-12 space-y-6">
        <div className="pt-8 px-4">
          <h1 className="text-3xl font-bold drop-shadow-lg text-white">Estadísticas</h1>
          <p className="text-white/70 drop-shadow-lg">
            Tu tiempo de enfoque con el pomodoro y el cronómetro.
          </p>
        </div>

        <Suspense fallback={<FocusStatsSkeleton />}>
          <StatsContent />
        </Suspense>
      </div>
    </div>
  )
}
