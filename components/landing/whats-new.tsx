"use client"

import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowRight, CalendarCheck, Repeat } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { parseTaskDate } from "@/lib/parse-task-date"
import { formatDue, toDateTimeLocalValue } from "@/lib/peru-time"
import { describeRecurrence } from "@/lib/recurrence"

const EXAMPLES = ["gym cada lunes 7am", "entregar informe mañana 5pm", "pagar luz el 15 de cada mes"]

const STEPS = ["Buscar fuentes", "Hacer las diapositivas", "Ensayar con el grupo"]

const MORE_NEWS = [
  { title: "Vista Hoy", text: "Lo atrasado, lo de hoy y lo que viene, en ese orden." },
  { title: "Tareas que se repiten", text: "Completas una y aparece la siguiente con su nueva fecha." },
  { title: "Arrastrar y soltar", text: "Ordena tus tareas o llévalas a Completadas con el ratón o el dedo." },
  { title: "Marcar al instante", text: "Sin esperas, y con Deshacer por si te equivocas." },
  { title: "Estadísticas de enfoque", text: "Tu tiempo por día y por tarea, y tu racha." },
  { title: "Un espacio más tuyo", text: "Avatar con emoji y color, y una bienvenida que cambia con la hora." },
]

/** Novedades de la última versión, con dos de ellas para probar sin tener cuenta. */
export function WhatsNew() {
  return (
    <section id="novedades" aria-labelledby="novedades-title" className="relative z-20 w-full scroll-mt-20 bg-[#0a0a0a] px-4 py-20 md:px-12 md:py-28">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-medium text-[#FCEE8E]">Tempo 2.0 · Diciembre de 2026</p>
        <h2 id="novedades-title" className="mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
          Lo nuevo en Tempo
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Apuntar y terminar tareas ahora cuesta menos. Pruébalo aquí mismo, sin crear una cuenta.
        </p>

        <div className="mt-12 grid gap-6 lg:grid-cols-5">
          <WrittenDateDemo />
          <SubtasksDemo />
        </div>

        <dl className="mt-14 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {MORE_NEWS.map(({ title, text }) => (
            <div key={title} className="border-t border-white/10 pt-4">
              <dt className="font-semibold text-white">{title}</dt>
              <dd className="mt-1 leading-relaxed text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-white/10 pt-10 sm:flex-row sm:items-center">
          <p className="text-2xl font-bold tracking-tight text-white md:text-3xl">¿Qué tienes que hacer hoy?</p>
          <Button asChild size="lg" className="group h-12 w-full rounded-full bg-white px-8 text-base font-semibold text-[#18181B] hover:bg-gray-100 sm:w-auto">
            <Link href="/auth/sign-up">
              Crear cuenta
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

function subscribeToClock(onChange: () => void) {
  const timer = setInterval(onChange, 10_000)
  return () => clearInterval(timer)
}

function WrittenDateDemo() {
  const [text, setText] = useState(EXAMPLES[0])
  // La página se genera antes de la visita: la fecha solo se conoce en el navegador
  const minute = useSyncExternalStore<number | null>(subscribeToClock, () => Math.floor(Date.now() / 60_000), () => null)
  const now = minute === null ? null : toDateTimeLocalValue(new Date(minute * 60_000))
  const parsed = now ? parseTaskDate(text, now) : null

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8 lg:col-span-3">
      <h3 className="text-xl font-semibold text-white">Escribe la fecha y ya está</h3>
      <p className="mt-2 text-muted-foreground">Tempo la entiende y la separa del nombre de la tarea.</p>

      <label htmlFor="demo-task" className="sr-only">Escribe una tarea con su fecha</label>
      <input
        id="demo-task"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={120}
        autoComplete="off"
        placeholder="¿Qué tienes que hacer?"
        className="mt-6 w-full rounded-2xl border border-white/20 bg-white/[0.07] px-4 py-3.5 text-base text-white placeholder:text-white/60 focus:border-white/50 focus:outline-none md:text-lg"
      />

      <div aria-live="polite" className="mt-3 min-h-[5.5rem] rounded-2xl bg-white/[0.04] p-4">
        {parsed && now ? (
          <>
            <p className="break-words font-medium text-white">{parsed.title}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="flex items-center gap-1.5 text-green-300">
                <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Vence {formatDue(parsed.dueDate, now)}
              </span>
              {parsed.recurrence && (
                <span className="flex items-center gap-1.5 text-white/70">
                  <Repeat className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Se repite {describeRecurrence(parsed.recurrence, parsed.dueDate)}
                </span>
              )}
            </div>
          </>
        ) : (
          now && <p className="text-sm text-white/60">Añade una fecha, como «mañana», «el viernes» o «cada mes».</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setText(example)}
            className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  )
}

function SubtasksDemo() {
  const [done, setDone] = useState([true, false, false])
  const count = done.filter(Boolean).length
  const isComplete = count === STEPS.length

  return (
    <div className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8 lg:col-span-2">
      <h3 className="text-xl font-semibold text-white">Divide lo grande en pasos</h3>
      <p className="mt-2 text-muted-foreground">Cada tarea puede llevar su propia lista de subtareas.</p>

      <div className="mt-6 flex-1 rounded-2xl bg-white/[0.04] p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-medium text-white">Preparar exposición</p>
          <p aria-live="polite" className={`shrink-0 text-sm tabular-nums transition-colors ${isComplete ? "text-[#FCEE8E]" : "text-white/60"}`}>
            {count} de {STEPS.length}
          </p>
        </div>
        <ul className="mt-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-3 py-2">
              <Checkbox
                id={`demo-step-${index}`}
                checked={done[index]}
                onCheckedChange={() => setDone((current) => current.map((value, i) => (i === index ? !value : value)))}
                className="h-5 w-5 rounded border-2 border-white/30 data-[state=checked]:border-[#FCEE8E] data-[state=checked]:bg-[#FCEE8E] data-[state=checked]:text-black"
              />
              <label htmlFor={`demo-step-${index}`} className="cursor-pointer">
                <span data-done={done[index]} className={`task-strike ${done[index] ? "text-white/60" : "text-white/90"}`}>
                  {step}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
