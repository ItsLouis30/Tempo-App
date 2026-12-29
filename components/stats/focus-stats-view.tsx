"use client"

import { useState } from "react"
import useSWR from "swr"
import { Clock, Flame, Trophy, type LucideIcon } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { formatDay, formatMinutes, getLastDays, getStreaks, getTopTasks, type FocusStats } from "@/lib/focus-stats"
import { DailyFocusChart } from "@/components/stats/daily-focus-chart"
import { TaskFocusChart } from "@/components/stats/task-focus-chart"

const RANGES = [7, 30] as const
const TOP_TASKS = 5

async function fetchFocusStats([, , days]: [string, string, number]): Promise<FocusStats> {
  const { data, error } = await createClient().rpc("get_focus_stats", {
    p_time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    p_days: days,
  })
  if (error) throw error
  return data
}

function StatTile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="glass-card p-5 max-sm:first:col-span-2">
      <p className="flex items-center gap-2 text-sm text-white/60">
        <Icon className="w-4 h-4" aria-hidden />
        {label}
      </p>
      <p className="mt-2 text-2xl md:text-3xl font-semibold text-white">{value}</p>
    </div>
  )
}

export function FocusStatsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="glass-card h-[104px] animate-pulse max-sm:first:col-span-2" />
        ))}
      </div>
      <div className="glass-panel h-[420px] animate-pulse" />
    </div>
  )
}

export function FocusStatsView({ userId }: { userId: string }) {
  const [range, setRange] = useState<number>(RANGES[0])
  const { data: stats, error, isLoading, isValidating, mutate } = useSWR(
    ["focus-stats", userId, range] as [string, string, number],
    fetchFocusStats,
    { keepPreviousData: true }
  )

  if (!stats) {
    if (!error) return <FocusStatsSkeleton />

    return (
      <div className="glass-panel p-10 text-center space-y-4">
        <p className="text-white/80">No se pudieron cargar las estadísticas.</p>
        <button
          onClick={() => mutate()}
          disabled={isValidating}
          className="px-5 py-2 rounded-full bg-white text-black text-sm font-medium disabled:opacity-60"
        >
          {isValidating ? "Cargando..." : "Reintentar"}
        </button>
      </div>
    )
  }

  if (Object.keys(stats.days).length === 0) {
    return (
      <div className="glass-panel p-10 text-center space-y-2">
        <Clock className="w-8 h-8 mx-auto text-white/40" aria-hidden />
        <p className="text-lg font-semibold text-white">Aún no hay sesiones</p>
        <p className="text-white/60 max-w-md mx-auto">
          Inicia un pomodoro o el cronómetro desde una tarea. A partir de ahora, cada sesión de un minuto o más aparecerá aquí.
        </p>
      </div>
    )
  }

  const streaks = getStreaks(stats)
  const days = getLastDays(stats, range)
  const total = days.reduce((sum, { minutes }) => sum + minutes, 0)
  const formatStreak = (count: number) => `${count} ${count === 1 ? "día" : "días"}`

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatTile icon={Clock} label="Hoy" value={formatMinutes(stats.days[stats.today] ?? 0)} />
        <StatTile icon={Flame} label="Racha actual" value={formatStreak(streaks.current)} />
        <StatTile icon={Trophy} label="Mejor racha" value={formatStreak(streaks.best)} />
      </div>

      <div
        role="group"
        aria-label="Periodo"
        className="inline-flex items-center gap-1 bg-black/30 rounded-full p-1 border border-white/10"
      >
        {RANGES.map((option) => (
          <button
            key={option}
            onClick={() => setRange(option)}
            aria-pressed={range === option}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              range === option ? "bg-white text-black shadow-sm" : "text-white/70 hover:text-white hover:bg-white/10"
            }`}
          >
            {option} días
          </button>
        ))}
      </div>

      <div className={`space-y-6 transition-opacity ${isLoading ? "opacity-60" : ""}`}>
        <section className="glass-panel p-6 md:p-8">
          <h2 className="text-lg font-semibold text-white">Enfoque por día</h2>
          <p className="text-sm text-white/60 mb-6">
            {formatMinutes(total)} en total, {formatMinutes(Math.round(total / range))} de media al día
          </p>
          <DailyFocusChart key={range} days={days} />
          <details className="mt-4 text-sm text-white/70">
            <summary className="cursor-pointer w-fit hover:text-white">Ver como tabla</summary>
            <table className="mt-3 w-full max-w-sm">
              <thead>
                <tr className="text-left text-white/60 border-b border-white/10">
                  <th className="py-1.5 font-medium">Día</th>
                  <th className="py-1.5 font-medium text-right">Tiempo</th>
                </tr>
              </thead>
              <tbody>
                {[...days].reverse().map(({ day, minutes }) => (
                  <tr key={day} className="border-b border-white/5">
                    <td className="py-1.5">{formatDay(day, { weekday: "short", day: "numeric", month: "short" })}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatMinutes(minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>

        <section className="glass-panel p-6 md:p-8">
          <h2 className="text-lg font-semibold text-white mb-6">Tareas con más tiempo</h2>
          {stats.tasks.length > 0 ? (
            <TaskFocusChart tasks={getTopTasks(stats, TOP_TASKS)} />
          ) : (
            <p className="text-sm text-white/60">No hay sesiones en los últimos {range} días.</p>
          )}
        </section>
      </div>
    </div>
  )
}
