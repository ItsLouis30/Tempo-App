"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { startBackgroundInterval } from "@/lib/background-interval"
import { Countdown } from "@/lib/countdown"

/**
 * Temporizador compartido por el pomodoro y el cronómetro.
 * `onComplete` recibe los minutos activos de la sesión (sin pausas).
 */
export function useCountdown(
  initialSeconds: number,
  onComplete: (activeMinutes: number) => void
) {
  const [countdown] = useState(() => new Countdown(initialSeconds))
  const [timeLeft, setTimeLeft] = useState(initialSeconds)
  const [isRunning, setIsRunning] = useState(false)

  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  })

  useEffect(() => {
    if (!isRunning) return

    const tick = () => {
      if (!countdown.isRunning) return
      const remaining = countdown.remainingSeconds
      setTimeLeft(remaining)
      if (remaining <= 0) {
        countdown.pause()
        setIsRunning(false)
        onCompleteRef.current(countdown.takeActiveMinutes())
      }
    }

    const stop = startBackgroundInterval(tick, 250)
    // Al volver a la pestaña, actualizar sin esperar al siguiente tick
    document.addEventListener("visibilitychange", tick)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", tick)
    }
  }, [isRunning, countdown])

  const toggle = useCallback(() => {
    if (countdown.isRunning) {
      countdown.pause()
      setTimeLeft(countdown.remainingSeconds)
    } else {
      countdown.start()
    }
    setIsRunning(countdown.isRunning)
  }, [countdown])

  const reset = useCallback((seconds: number) => {
    countdown.reset(seconds)
    setTimeLeft(seconds)
    setIsRunning(false)
  }, [countdown])

  const setRemaining = useCallback((seconds: number) => {
    countdown.setRemaining(seconds)
    setTimeLeft(seconds)
  }, [countdown])

  const takeActiveMinutes = useCallback(() => countdown.takeActiveMinutes(), [countdown])

  return { timeLeft, isRunning, toggle, reset, setRemaining, takeActiveMinutes }
}
