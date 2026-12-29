import { getWeekday } from "@/lib/peru-time"

type Moment = "earlyMorning" | "morning" | "afternoon" | "night"

const TITLES: Record<Moment, string[]> = {
  earlyMorning: ["Buenas noches", "Hola", "Noche larga", "Qué bueno verte"],
  morning: ["Buenos días", "Buen día", "Qué bueno verte", "Hola"],
  afternoon: ["Buenas tardes", "Hola de nuevo", "Qué bueno verte", "Hola"],
  night: ["Buenas noches", "Qué bueno verte", "Hola de nuevo", "Hola"],
}

const SUBTITLES: Record<Moment, string[]> = {
  earlyMorning: [
    "Todo está más callado a esta hora.",
    "Apunta lo que tengas en mente y a descansar.",
    "Aquí estamos, sin prisa.",
    "Deja aquí la idea; mañana la retomas.",
  ],
  morning: [
    "Hoy es un buen día para avanzar.",
    "Un café y empezamos.",
    "¿Por dónde quieres empezar?",
    "El día recién empieza.",
    "Tu espacio está listo.",
    "Vamos paso a paso.",
  ],
  afternoon: [
    "Sigamos donde lo dejaste.",
    "Buen momento para retomar el ritmo.",
    "¿Qué te gustaría sacar adelante?",
    "Una cosa a la vez.",
    "Respira, y vamos con lo siguiente.",
    "Tu espacio está listo.",
  ],
  night: [
    "Cierra el día a tu ritmo.",
    "¿Algo que apuntar antes de descansar?",
    "Deja aquí los pendientes y descansa la mente.",
    "Lo de hoy ya cuenta.",
    "Un último repaso y listo.",
  ],
}

function getMoment(hour: number): Moment {
  if (hour < 5) return "earlyMorning"
  if (hour < 12) return "morning"
  if (hour < 19) return "afternoon"
  return "night"
}

/** Frases que solo tienen sentido ciertos días. */
function getDaySubtitles(weekday: number, moment: Moment): string[] {
  const isDaytime = moment === "morning" || moment === "afternoon"
  if (weekday === 1 && moment === "morning") return ["Semana nueva, página en blanco.", "Empecemos la semana con calma."]
  if (weekday === 5 && moment === "afternoon") return ["Ya es viernes. Queda poco.", "Buen cierre de semana."]
  if ((weekday === 6 || weekday === 0) && isDaytime) return ["Fin de semana: hoy sin prisa.", "Un rato para ti y para lo tuyo."]
  if (weekday === 0 && moment === "night") return ["Mañana empieza otra semana. Con calma."]
  return []
}

/**
 * Bienvenida según el momento del día. `seed` cambia en cada visita para que no salga
 * siempre la misma; con el mismo `seed`, varía cada hora.
 */
export function getWelcome(localNow: string, seed: number) {
  const hour = Number(localNow.slice(11, 13))
  const moment = getMoment(hour)
  const titles = TITLES[moment]
  const subtitles = [...SUBTITLES[moment], ...getDaySubtitles(getWeekday(localNow.slice(0, 10)), moment)]

  return {
    title: titles[(seed + hour) % titles.length],
    subtitle: subtitles[(Math.floor(seed / titles.length) + hour) % subtitles.length],
  }
}

/** Posición del sol (6:00 a 18:00) o de la luna (18:00 a 6:00) en su recorrido, de 0 a 1. */
export function getSkyPosition(localNow: string) {
  const hours = Number(localNow.slice(11, 13)) + Number(localNow.slice(14, 16)) / 60
  const isDay = hours >= 6 && hours < 18
  return { isDay, progress: isDay ? (hours - 6) / 12 : ((hours + 6) % 24) / 12 }
}
