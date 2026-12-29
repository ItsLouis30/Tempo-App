"use client"

import { useState } from "react"
import { formatDay, formatMinutes, getAxisTicks, type FocusDay } from "@/lib/focus-stats"

/**
 * Una columna por día. Al pasar el ratón, tocar o usar las flechas del teclado se
 * muestra el valor de ese día.
 */
export function DailyFocusChart({ days }: { days: FocusDay[] }) {
  const [active, setActive] = useState<number | null>(null)

  const ticks = getAxisTicks(Math.max(...days.map(({ minutes }) => minutes)))
  const top = ticks[ticks.length - 1]
  const isWeek = days.length <= 7

  const formatLabel = (day: string) =>
    formatDay(day, isWeek ? { weekday: "short", day: "numeric" } : { day: "numeric", month: "short" })
  // Con muchos días, una etiqueta cada 7 contando desde hoy
  const hasLabel = (index: number) => isWeek || (days.length - 1 - index) % 7 === 0

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setActive((current) => Math.min(days.length - 1, Math.max(0, (current ?? days.length - 1) + step)))
  }

  const describe = ({ day, minutes }: FocusDay) =>
    `${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}: ${formatMinutes(minutes)}`

  return (
    <div className="flex gap-3">
      {/* Eje */}
      <div className="relative h-56 w-12 shrink-0 text-xs text-white/60 tabular-nums" aria-hidden>
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2 whitespace-nowrap"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {top > 60 ? `${tick / 60} h` : `${tick} min`}
          </span>
        ))}
      </div>

      <div className="flex-1 min-w-0">
        <div
          tabIndex={0}
          role="group"
          aria-label="Minutos de enfoque por día. Usa las flechas para recorrer los días."
          onKeyDown={handleKeyDown}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setActive((current) => current ?? days.length - 1)}
          onBlur={() => setActive(null)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          className="relative h-56 flex rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className={`absolute inset-x-0 h-px ${tick === 0 ? "bg-white/25" : "bg-white/10"}`}
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}

          {days.map(({ day, minutes }, index) => (
            <div
              key={day}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              className="relative flex-1 flex items-end justify-center px-px"
            >
              {minutes > 0 && (
                <div
                  className={`w-full max-w-6 rounded-t bg-[#338ced] ${active === index ? "brightness-125" : ""}`}
                  style={{ height: `${(minutes / top) * 100}%`, minHeight: 2 }}
                />
              )}
            </div>
          ))}

          {active !== null && (
            <div
              className="absolute z-10 pointer-events-none rounded-lg border border-white/15 bg-[#1C1C1E] px-3 py-2 shadow-xl whitespace-nowrap"
              style={{
                bottom: `min(calc(${(days[active].minutes / top) * 100}% + 8px), calc(100% - 3rem))`,
                left: `${((active + 0.5) / days.length) * 100}%`,
                // De 0 % en el primer día a -100 % en el último: nunca se sale del gráfico
                transform: `translateX(${(-active / (days.length - 1)) * 100}%)`,
              }}
            >
              <p className="text-sm font-semibold text-white">{formatMinutes(days[active].minutes)}</p>
              <p className="text-xs text-white/60">
                {formatDay(days[active].day, { weekday: "long", day: "numeric", month: "long" })}
              </p>
            </div>
          )}
          <span className="sr-only" aria-live="polite">{active !== null && describe(days[active])}</span>
        </div>

        <div className="flex mt-2 h-8 text-xs text-white/60" aria-hidden>
          {days.map(({ day }, index) => (
            <div key={day} className="relative flex-1">
              {hasLabel(index) && (
                <span className={`absolute left-1/2 -translate-x-1/2 text-center ${isWeek ? "" : "whitespace-nowrap"}`}>
                  {formatLabel(day)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
