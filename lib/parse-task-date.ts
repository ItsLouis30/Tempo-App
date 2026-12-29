import { addDays, END_OF_DAY, getWeekday } from "@/lib/peru-time"
import type { Recurrence } from "@/lib/recurrence"

export interface ParsedTask {
  /** El texto sin la parte de la fecha. */
  title: string
  /** Fecha límite, "AAAA-MM-DDTHH:MM" en hora de Perú. */
  dueDate: string
  /** "cada lunes", "todos los días"...; null si no se repite. */
  recurrence: Recurrence | null
}

interface Found {
  start: number
  end: number
  /** "AAAA-MM-DD" */
  day?: string
  /** "HH:MM" */
  time?: string
  /** "a las 5": no dice si es de la mañana o de la tarde. */
  ambiguous?: boolean
  /** El texto se queda en el título, porque dice más que la fecha ("esta noche"). */
  keep?: boolean
  recurrence?: Recurrence
  /** Primera vez que toca, a partir de un día. */
  firstDay?: (from: string) => string | null
}

const WEEKDAYS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const NUMBERS: Record<string, number> = {
  un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
}

const WEEKDAY = `(${WEEKDAYS.join("|")})`
const MONTH =
  "(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:tiembre)?|set(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)"
// Palabras que acompañan a la fecha y se van con ella: "para el lunes", "antes del 15"
const LEAD = String.raw`(?:\b(?:para|hasta|antes)\s+)?`
const LEAD_ARTICLE = String.raw`${LEAD}(?:\b(?:el|del|este|al)\s+(?:proximo\s+|dia\s+)?)?`
const TIME_LEAD = String.raw`(?:\b(?:para|desde|hasta|antes de)\s+)?`
const MERIDIEM = String.raw`(a\.?\s?m\b\.?|p\.?\s?m\b\.?)`

const pad = (value: number) => String(value).padStart(2, "0")

/** Quita tildes y mayúsculas sin cambiar la longitud, para poder recortar el texto original. */
function fold(text: string): string {
  const plain: Record<string, string> = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ü: "u", ñ: "n" }
  return text.toLowerCase().replace(/[áéíóúüñ]/g, (letter) => plain[letter])
}

/** null si ese día no existe (31 de febrero). */
function toDay(year: number, month: number, date: number): string | null {
  const result = new Date(Date.UTC(year, month - 1, date))
  return result.getUTCMonth() === month - 1 && result.getUTCDate() === date
    ? result.toISOString().slice(0, 10)
    : null
}

function toTime(hour: number, minute: number): string | null {
  return hour <= 23 && minute <= 59 ? `${pad(hour)}:${pad(minute)}` : null
}

/** Día y mes sin año: el próximo que llegue. */
function nextDayAndMonth(today: string, month: number, date: number): string | null {
  const year = Number(today.slice(0, 4))
  for (let i = 0; i <= 4; i++) {
    const day = toDay(year + i, month, date)
    if (day && day >= today) return day
  }
  return null
}

/** Solo el número del día: el próximo que llegue. */
function nextDate(today: string, date: number): string | null {
  const [year, month] = today.split("-").map(Number)
  for (let i = 0; i <= 2; i++) {
    const first = new Date(Date.UTC(year, month - 1 + i, 1))
    const day = toDay(first.getUTCFullYear(), first.getUTCMonth() + 1, date)
    if (day && day >= today) return day
  }
  return null
}

function nextWeekday(today: string, name: string): string {
  const distance = (WEEKDAYS.indexOf(name) - getWeekday(today) + 7) % 7
  return addDays(today, distance || 7)
}

/** Busca todas las apariciones y se queda con la última, que es donde se suele poner la fecha. */
function findLast(
  text: string,
  patterns: [pattern: string, resolve: (match: RegExpMatchArray) => Omit<Found, "start" | "end"> | null][]
): Found | null {
  let best: Found | null = null
  for (const [pattern, resolve] of patterns) {
    for (const match of text.matchAll(new RegExp(pattern, "g"))) {
      const value = resolve(match)
      if (!value) continue
      const found = { ...value, start: match.index, end: match.index + match[0].length }
      if (!best || found.end > best.end || (found.end === best.end && found.start < best.start)) best = found
    }
  }
  return best
}

const PERIODS: Record<string, Recurrence> = { dia: "daily", semana: "weekly", mes: "monthly", ano: "yearly" }

function findRecurrence(text: string): Found | null {
  const sameDay = (day: string) => day
  const skipWeekend = (day: string) => addDays(day, { 6: 2, 0: 1 }[getWeekday(day)] ?? 0)

  return findLast(text, [
    // "cada día", "todos los meses", "una vez al mes"
    [
      String.raw`(?<!\d\s+de\s+)\b(?:cada|una\s+vez\s+(?:al?|por)(?:\s+la)?)\s+(dia|semana|mes|ano)\b(?!\s+santa\b)`,
      (m) => ({ recurrence: PERIODS[m[1]], firstDay: sameDay }),
    ],
    [
      String.raw`\btod[oa]s\s+l[oa]s\s+(dia|semana|mes|ano)(?:e?s)\b`,
      (m) => ({ recurrence: PERIODS[m[1]], firstDay: sameDay }),
    ],
    [
      String.raw`\b(diaria|semanal|mensual|anual)mente\b`,
      (m) => ({
        recurrence: ({ diaria: "daily", semanal: "weekly", mensual: "monthly", anual: "yearly" } as const)[
          m[1] as "diaria" | "semanal" | "mensual" | "anual"
        ],
        firstDay: sameDay,
      }),
    ],
    // "cada noche": se queda en el título, porque dice más que "cada día"
    [
      String.raw`\b(?:cada\s+(?:manana|tarde|noche)|todas\s+las\s+(?:manana|tarde|noche)s)\b`,
      () => ({ recurrence: "daily", firstDay: sameDay, keep: true }),
    ],
    [
      String.raw`\b(?:de\s+lunes\s+a\s+viernes|entre\s+semana)\b`,
      () => ({ recurrence: "weekdays", firstDay: skipWeekend }),
    ],
    // "cada lunes", "los viernes"; varios días a la vez no se pueden guardar
    [
      String.raw`\b(?:cada|(?:todos\s+)?los)\s+${WEEKDAY}s?\b(?!\s*(?:a|al|y|e|,)\s+(?:los\s+)?${WEEKDAY}s?\b)`,
      (m) => ({
        recurrence: "weekly",
        firstDay: (from) => addDays(from, (WEEKDAYS.indexOf(m[1]) - getWeekday(from) + 7) % 7),
      }),
    ],
    // "el 15 de cada mes"
    [
      String.raw`${LEAD}\b(?:el|los|cada)\s+(?:dias?\s+)?(\d{1,2})\s+de\s+(?:cada|todos\s+los)\s+mes(?:es)?\b`,
      (m) => (toDay(2000, 1, Number(m[1])) ? { recurrence: "monthly", firstDay: (from) => nextDate(from, Number(m[1])) } : null),
    ],
  ])
}

function findDate(text: string, now: string): Found | null {
  const today = now.slice(0, 10)
  const before = (match: RegExpMatchArray) => text.slice(0, match.index)
  const after = (match: RegExpMatchArray) => text.slice(match.index! + match[0].length)
  const asDay = (day: string | null) => (day ? { day } : null)

  return findLast(text, [
    // "hoy", "mañana", "pasado mañana"; no "por la mañana"
    [
      String.raw`(?:\b(?:para|hasta|antes de|de)\s+)?\b(hoy|pasado\s+manana|manana)\b`,
      (m) => {
        if (/\b(?:la|esta|cada|una)\s+$/.test(before(m))) return null
        return { day: addDays(today, m[1] === "hoy" ? 0 : m[1] === "manana" ? 1 : 2) }
      },
    ],
    [String.raw`\besta\s+(?:noche|tarde|manana)\b`, () => ({ day: today, keep: true })],
    // "el viernes", "lunes que viene"; no "los lunes", "cada lunes" ni "lunes a viernes"
    [
      String.raw`${LEAD_ARTICLE}\b${WEEKDAY}\b(?:\s+(?:que\s+viene|proximo)\b)?`,
      (m) => {
        const isRange =
          new RegExp(String.raw`^\s*(?:a|al|y|,)\s+${WEEKDAY}\b`).test(after(m)) ||
          new RegExp(String.raw`\b${WEEKDAY}\s*(?:a|y|,)\s*$`).test(before(m))
        if (isRange || /\b(?:los|cada|santo|santa)\s+$/.test(before(m))) return null
        return { day: nextWeekday(today, m[1]) }
      },
    ],
    // "15 de enero", "lunes 4 de enero de 2027"
    [
      String.raw`${LEAD_ARTICLE}(?:\b${WEEKDAY}\s+)?\b(\d{1,2})\s+(?:de\s+)?${MONTH}\b(?:\s+(?:del?\s+)?(20\d{2})\b)?`,
      (m) => {
        const name = m[3].slice(0, 3)
        const month = MONTHS.indexOf(name === "set" ? "sep" : name) + 1
        const date = Number(m[2])
        return asDay(m[4] ? toDay(Number(m[4]), month, date) : nextDayAndMonth(today, month, date))
      },
    ],
    // "15/1", "15/01/2027"; no "1/2 kilo"
    [
      String.raw`(${LEAD_ARTICLE})(?<![\d/])(\d{1,2})/(\d{1,2})(?:/(20\d{2}|\d{2}))?(?![\d/])`,
      (m) => {
        const [date, month] = [Number(m[2]), Number(m[3])]
        if (!m[1] && !m[4] && /^(?:[1-3]\/[2-4])$/.test(`${m[2]}/${m[3]}`)) return null
        if (m[4]) return asDay(toDay(Number(m[4].slice(-2)) + 2000, month, date))
        return asDay(nextDayAndMonth(today, month, date))
      },
    ],
    // "el 15", solo si no sigue otra palabra ("leer el 15 capítulo")
    [
      String.raw`${LEAD}\b(?:el|del|al)\s+(?:dia\s+)?(\d{1,2})(?=\s*$|\s*[,.;)|]|\s+(?:a\s+las?|al\s+mediodia|\d{1,2}(?::\d{2}|\s*[ap]\.?\s?m))\b)`,
      (m) => asDay(nextDate(today, Number(m[1]))),
    ],
    // "lunes 4", si de verdad cae en lunes
    [
      String.raw`${LEAD_ARTICLE}\b${WEEKDAY}\s+(\d{1,2})(?![\d:/]|\s*(?:[ap]\.?\s?m\b|h\b|de\b))`,
      (m) => {
        const day = nextDate(today, Number(m[2]))
        return day && getWeekday(day) === WEEKDAYS.indexOf(m[1]) ? { day } : null
      },
    ],
    // "en 3 días", "dentro de dos horas"
    [
      String.raw`\b(?:en|dentro\s+de)\s+(\d{1,3}|${Object.keys(NUMBERS).join("|")})\s+(min(?:uto)?s?|horas?|dias?|semanas?)\b`,
      (m) => {
        const amount = NUMBERS[m[1]] ?? Number(m[1])
        if (m[2].startsWith("dia")) return { day: addDays(today, amount) }
        if (m[2].startsWith("semana")) return { day: addDays(today, amount * 7) }
        const moment = new Date(`${now}:00Z`)
        moment.setUTCMinutes(moment.getUTCMinutes() + amount * (m[2].startsWith("hora") ? 60 : 1))
        const value = moment.toISOString()
        return { day: value.slice(0, 10), time: value.slice(11, 16) }
      },
    ],
  ])
}

function findTime(text: string, hasDate: boolean): Found | null {
  const asTime = (time: string | null, ambiguous = false) => (time ? { time, ambiguous } : null)

  const withPartOfDay = (hour: number, minute: number, part: string) => {
    if (hour > 12) return asTime(toTime(hour, minute))
    if (hour === 0) return null
    if (part === "noche" && hour === 12) return asTime(END_OF_DAY)
    if (part === "madrugada") return asTime(toTime(hour % 12, minute))
    if (part === "manana") return asTime(toTime(hour, minute))
    return asTime(toTime((hour % 12) + 12, minute))
  }

  return findLast(text, [
    // "5pm", "a las 5:30 p. m."
    [
      String.raw`${TIME_LEAD}(?:\ba\s+)?(?:\blas?\s+)?(?<![\d:/.])(\d{1,2})(?:[:.](\d{2}))?\s*${MERIDIEM}`,
      (m) => {
        const hour = Number(m[1])
        if (hour < 1 || hour > 12) return null
        return asTime(toTime((hour % 12) + (m[3].startsWith("p") ? 12 : 0), Number(m[2] ?? 0)))
      },
    ],
    // "a las 5", "a las 5 y media de la tarde"
    [
      String.raw`${TIME_LEAD}\ba\s+las?\s+(\d{1,2})(?:[:.](\d{2}))?(?![\d:/]|\s*[ap]\.?\s?m\b)(?:\s+y\s+(media|cuarto)\b)?(?:\s*(?:h|hs|hrs|horas)\b)?(?:\s+(?:de|en|por)\s+la\s+(manana|tarde|noche|madrugada)\b)?`,
      (m) => {
        const hour = Number(m[1])
        const minute = m[3] === "media" ? 30 : m[3] === "cuarto" ? 15 : Number(m[2] ?? 0)
        if (m[4]) return withPartOfDay(hour, minute, m[4])
        return asTime(toTime(hour, minute), hour >= 1 && hour <= 11)
      },
    ],
    // "5 de la tarde"
    [
      String.raw`(?<![\d:/])\b(\d{1,2})(?::(\d{2}))?\s+de\s+la\s+(manana|tarde|noche|madrugada)\b`,
      (m) => withPartOfDay(Number(m[1]), Number(m[2] ?? 0), m[3]),
    ],
    // "17:00"; una cifra suelta solo cuenta junto a una fecha ("Juan 3:16" no es una hora)
    [
      String.raw`(?<![\d:/])\b(\d{1,2}):(\d{2})(?![\d:/]|\s*[ap]\.?\s?m\b)(?:\s*(?:h|hs|hrs)\b)?`,
      (m) => {
        if (!hasDate && m[1].length < 2) return null
        return asTime(toTime(Number(m[1]), Number(m[2])), m[1].length < 2 && Number(m[1]) > 0)
      },
    ],
    [String.raw`${TIME_LEAD}\bal?\s+mediodia\b`, () => asTime("12:00")],
  ])
}

const addTwelveHours = (time: string) => `${pad(Number(time.slice(0, 2)) + 12)}${time.slice(2)}`

/**
 * Busca una fecha escrita en español dentro del nombre de una tarea:
 * "entregar informe mañana 5pm" → "entregar informe", mañana a las 17:00.
 * Devuelve null si no hay ninguna. `now` va en hora de Perú ("AAAA-MM-DDTHH:MM").
 */
export function parseTaskDate(input: string, now: string): ParsedTask | null {
  const original = input.normalize("NFC").trim()
  const text = fold(original)
  if (text.length !== original.length) return null

  // Lo ya leído se tapa, para que no se lea dos veces
  const cover = (value: string, found: Found | null) =>
    found ? value.slice(0, found.start) + "|".repeat(found.end - found.start) + value.slice(found.end) : value

  const repeat = findRecurrence(text)
  const withoutRepeat = cover(text, repeat)
  const date = findDate(withoutRepeat, now)
  const hour = date?.time ? null : findTime(cover(withoutRepeat, date), date !== null || repeat !== null)
  if (!repeat && !date && !hour) return null

  const today = now.slice(0, 10)
  let day = date?.day ?? today
  let time = date?.time ?? hour?.time ?? END_OF_DAY

  const isPast = () => `${day}T${time}` <= now

  if (repeat && !date) {
    // "cada lunes a las 5": la primera vez que toque
    if (hour?.ambiguous && Number(time.slice(0, 2)) <= 6) time = addTwelveHours(time)
    day = repeat.firstDay?.(today) ?? today
    if (isPast()) day = repeat.firstDay?.(addDays(today, 1)) ?? day
  } else if (hour?.time) {
    if (hour.ambiguous) {
      // "a las 5" suele ser por la tarde; "a las 9", por la mañana, salvo que ya haya pasado
      if (Number(time.slice(0, 2)) <= 6 || isPast()) time = addTwelveHours(time)
      if (!date && isPast()) time = hour.time
    }
    if (!date && isPast()) {
      day = addDays(today, 1)
      if (hour.ambiguous && Number(time.slice(0, 2)) <= 6) time = addTwelveHours(time)
    }
  }

  const removed = [repeat, date, hour]
    .filter((found): found is Found => found !== null && !found.keep)
    .sort((a, b) => b.start - a.start)
  let title = original
  for (const { start, end } of removed) title = `${title.slice(0, start)} ${title.slice(end)}`
  title = title
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?)])/g, "$1")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")

  // Si solo se escribió la fecha, hace falta algún nombre
  return { title: title || original, dueDate: `${day}T${time}`, recurrence: repeat?.recurrence ?? null }
}
