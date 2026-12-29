/**
 * Cuenta atrás basada en la hora real, no en contar "ticks": aunque el navegador
 * se retrase, el tiempo restante siempre es correcto. Además mide el tiempo
 * activo, sin incluir las pausas.
 */
export class Countdown {
  private remainingMs: number
  private activeMs = 0
  private lastSync: number | null = null // null = en pausa

  constructor(seconds: number, private readonly now: () => number = Date.now) {
    this.remainingMs = seconds * 1000
  }

  start() {
    this.lastSync ??= this.now()
  }

  pause() {
    this.sync()
    this.lastSync = null
  }

  /** Empieza una sesión nueva, en pausa y con el tiempo activo a cero. */
  reset(seconds: number) {
    this.remainingMs = seconds * 1000
    this.activeMs = 0
    this.lastSync = null
  }

  /** Cambia el tiempo restante sin perder el tiempo activo ni detenerse. */
  setRemaining(seconds: number) {
    this.sync()
    this.remainingMs = seconds * 1000
  }

  get isRunning() {
    return this.lastSync !== null
  }

  get remainingSeconds() {
    this.sync()
    return Math.ceil(this.remainingMs / 1000)
  }

  /**
   * Minutos completos de tiempo activo que aún no se han recogido. Al recogerlos se
   * descuentan, así que nunca se cuentan dos veces.
   */
  takeActiveMinutes() {
    this.sync()
    const minutes = Math.floor(this.activeMs / 60000)
    this.activeMs -= minutes * 60000
    return minutes
  }

  private sync() {
    if (this.lastSync === null) return
    const now = this.now()
    // Nunca cuenta más allá del final (p. ej. si el equipo estuvo suspendido)
    const elapsed = Math.min(Math.max(0, now - this.lastSync), this.remainingMs)
    this.remainingMs -= elapsed
    this.activeMs += elapsed
    this.lastSync = now
  }
}
