"use client"

import { useState, useSyncExternalStore } from "react"
import { AnimatePresence, motion, MotionConfig } from "framer-motion"
import { SkyClock } from "@/components/dashboard/sky-clock"
import { toDateTimeLocalValue } from "@/lib/peru-time"
import { getWelcome } from "@/lib/welcome"

const getMinute = () => Math.floor(Date.now() / 60_000)

function subscribeToClock(onChange: () => void) {
  const timer = setInterval(onChange, 5_000)
  return () => clearInterval(timer)
}

interface WelcomeHeaderProps {
  firstName: string
  /** Minuto en que respondió el servidor, para que el primer dibujo coincida. */
  initialMinute: number
  seed: number
}

export function WelcomeHeader({ firstName, initialMinute, seed }: WelcomeHeaderProps) {
  const minute = useSyncExternalStore(subscribeToClock, getMinute, () => initialMinute)
  // La frase se mantiene al volver a esta página; solo cambia con la hora o al recargar
  const [visitSeed] = useState(seed)

  const localNow = toDateTimeLocalValue(new Date(minute * 60_000))
  const { title, subtitle } = getWelcome(localNow, visitSeed)

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex items-center justify-between gap-8">
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={`${title}|${subtitle}`} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
              <h1 className="mb-2 text-3xl font-bold text-white drop-shadow-md md:text-5xl">
                <RevealedText text={`${title}, ${firstName}`} />
              </h1>
              <p className="font-medium text-white/70 md:text-xl">
                <RevealedText text={subtitle} delay={0.35} />
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <SkyClock localNow={localNow} />
      </div>
    </MotionConfig>
  )
}

/** Texto que aparece palabra por palabra. */
function RevealedText({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, index) => (
          <span key={index}>
            {index > 0 && " "}
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.5, delay: delay + index * 0.07, ease: "easeOut" }}
            >
              {word}
            </motion.span>
          </span>
        ))}
      </span>
    </>
  )
}
