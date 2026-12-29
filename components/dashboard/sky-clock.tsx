"use client"

import { useEffect, useId } from "react"
import { animate, motion, useMotionValue, useTransform } from "framer-motion"
import { formatTime } from "@/lib/peru-time"
import { getSkyPosition } from "@/lib/welcome"

const WIDTH = 260
const HORIZON = 104
const RADIUS_X = 112
const RADIUS_Y = 84
const ARC = `M ${WIDTH / 2 - RADIUS_X} ${HORIZON} A ${RADIUS_X} ${RADIUS_Y} 0 0 1 ${WIDTH / 2 + RADIUS_X} ${HORIZON}`

const STARS = [
  { x: 62, y: 22, r: 1.1 },
  { x: 98, y: 8, r: 0.8 },
  { x: 176, y: 10, r: 1 },
  { x: 216, y: 34, r: 0.8 },
  { x: 24, y: 52, r: 0.9 },
]

const dateFormatter = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })

/** Hora y fecha bajo el recorrido del sol, o de la luna por la noche. Solo en pantallas anchas. */
export function SkyClock({ localNow }: { localNow: string }) {
  const id = useId()
  const { isDay, progress } = getSkyPosition(localNow)
  const [day, time] = localNow.split("T")

  // Al entrar, el astro sube desde el horizonte hasta su sitio
  const position = useMotionValue(0)
  useEffect(() => {
    const controls = animate(position, progress, { duration: 1.6, ease: "easeOut" })
    return () => controls.stop()
  }, [position, progress])

  const cx = useTransform(position, (value) => WIDTH / 2 - RADIUS_X * Math.cos(Math.PI * value))
  const cy = useTransform(position, (value) => HORIZON - RADIUS_Y * Math.sin(Math.PI * value))
  const color = isDay ? "#FCD98E" : "#C9D6F2"

  return (
    <div className="relative hidden shrink-0 md:block" style={{ width: WIDTH }}>
      <svg viewBox={`0 0 ${WIDTH} 116`} fill="none" aria-hidden="true" className="block w-full overflow-visible">
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0%" stopColor={color} stopOpacity="0.45" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-horizon`}>
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="50%" stopColor="white" stopOpacity="0.3" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>

        {!isDay &&
          STARS.map((star, index) => (
            <motion.circle
              key={index}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              transition={{ duration: 1, delay: 0.4 + index * 0.2 }}
            />
          ))}

        <path d={ARC} stroke="white" strokeOpacity="0.2" strokeDasharray="1 6" strokeLinecap="round" />
        <motion.path d={ARC} stroke={color} strokeOpacity="0.6" strokeWidth="1.5" style={{ pathLength: position }} />
        <rect x="0" y={HORIZON} width={WIDTH} height="1" fill={`url(#${id}-horizon)`} />

        <motion.circle cx={cx} cy={cy} r="30" fill={`url(#${id}-glow)`} />
        <motion.circle cx={cx} cy={cy} r={isDay ? 7 : 6} fill={color} />
      </svg>

      <div className="absolute inset-x-0 bottom-5 text-center">
        <p className="text-2xl font-semibold tabular-nums text-white">{formatTime(time)}</p>
        <p className="mt-0.5 text-xs text-white/70 first-letter:uppercase">
          {dateFormatter.format(new Date(`${day}T00:00:00Z`))}
        </p>
      </div>
    </div>
  )
}
