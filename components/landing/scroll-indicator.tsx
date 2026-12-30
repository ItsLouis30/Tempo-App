"use client"

import { type RefObject, useCallback, useEffect, useRef, useState } from "react"
import type { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLenis } from "lenis/react"

const SECTIONS = [
  "Inicio",
  "Gestión de tareas y Calendario",
  "Pomodoro",
  "Música y ambiente",
  "Personalización y Tableros",
  "Novedades",
]
const LAST = SECTIONS.length - 1

const getNewsTop = () => (document.getElementById("novedades")?.getBoundingClientRect().top ?? 0) + window.scrollY

/** Altura de la página en la que empieza cada sección, en el mismo orden que SECTIONS. */
function getStarts({ start, end }: ScrollTrigger): number[] {
  const slide = (end - start) / 4
  // Novedades cuenta desde que ocupa media pantalla
  return [0, start, start + slide, start + slide * 2, start + slide * 3, getNewsTop() - window.innerHeight / 2]
}

/** Puntos de la izquierda: en qué sección estás y cuánto falta para la siguiente. */
export function ScrollIndicator({ slidesRef }: { slidesRef: RefObject<ScrollTrigger | null> }) {
  const [active, setActive] = useState(0)
  const lineRef = useRef<HTMLDivElement>(null)

  const update = useCallback(() => {
    const slides = slidesRef.current
    if (!slides || !lineRef.current) return

    const starts = getStarts(slides)
    const y = window.scrollY
    const index = Math.max(0, starts.findLastIndex((start) => y >= start))
    const toNext = index < LAST ? (y - starts[index]) / (starts[index + 1] - starts[index]) : 0

    // La línea se mueve sin pasar por React, para que vaya a la par del desplazamiento
    lineRef.current.style.transform = `scaleY(${(index + toNext) / LAST})`
    setActive(index)
  }, [slidesRef])

  const lenis = useLenis(update)

  useEffect(() => {
    const frame = requestAnimationFrame(update)
    window.addEventListener("resize", update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", update)
    }
  }, [update])

  const goTo = (index: number) => {
    const slides = slidesRef.current
    if (!slides) return
    const slide = (slides.end - slides.start) / 4
    // 2 px de margen: al redondear, podría quedarse en la diapositiva anterior
    const target =
      index === 0 ? 0 : index === LAST ? getNewsTop() - 60 : slides.start + slide * (index - 1) + 2
    lenis?.scrollTo(target, { duration: 1 })
  }

  return (
    <nav
      aria-label="Secciones de la página"
      className="hidden min-[1440px]:flex fixed left-8 top-1/2 -translate-y-1/2 z-[110] flex-col items-center gap-6 group/nav opacity-60 hover:opacity-100 transition-opacity duration-300 py-4"
    >
      <div className="absolute top-8 bottom-8 left-1/2 -translate-x-1/2 w-[2px] bg-white/10 -z-10" />
      <div className="absolute top-8 bottom-8 left-1/2 -ml-px w-[2px] -z-10">
        <div ref={lineRef} className="h-full w-full origin-top bg-white/60" style={{ transform: "scaleY(0)" }} />
      </div>

      {SECTIONS.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          aria-current={active === index ? "true" : undefined}
          onClick={() => goTo(index)}
          className="group/dot relative flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <span className="absolute left-10 px-3 py-1.5 rounded-md bg-[#121214]/90 backdrop-blur-md border border-white/10 text-white/90 text-sm font-medium whitespace-nowrap opacity-0 group-hover/nav:opacity-100 -translate-x-4 group-hover/nav:translate-x-0 transition-all duration-300 pointer-events-none shadow-lg">
            {label}
          </span>
          <span
            className={`h-3 w-3 rounded-full transition-[transform,background-color,box-shadow] duration-150 ${
              active === index
                ? "scale-[1.3] bg-white shadow-[0_0_15px_rgba(255,255,255,1)]"
                : active > index
                  ? "bg-[#9d9d9d]"
                  : "bg-[#3b3b3b] group-hover/dot:scale-110 group-hover/dot:bg-[#858585]"
            }`}
          />
        </button>
      ))}
    </nav>
  )
}
