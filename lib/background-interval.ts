/**
 * setInterval que no se frena cuando la pestaña está oculta.
 *
 * Los navegadores limitan los temporizadores de las pestañas en segundo plano
 * (hasta 1 por minuto). Los de un Web Worker no sufren ese límite. Si no se puede
 * crear el worker se usa setInterval normal.
 *
 * Devuelve la función para detenerlo.
 */
export function startBackgroundInterval(callback: () => void, ms: number): () => void {
  try {
    const url = URL.createObjectURL(
      new Blob([`setInterval(() => postMessage(0), ${Number(ms)})`], {
        type: "text/javascript",
      })
    )
    const worker = new Worker(url)
    let fallback: ReturnType<typeof setInterval> | undefined

    worker.onmessage = () => callback()
    worker.onerror = () => {
      worker.terminate()
      fallback ??= setInterval(callback, ms)
    }

    return () => {
      worker.terminate()
      URL.revokeObjectURL(url)
      clearInterval(fallback)
    }
  } catch {
    const interval = setInterval(callback, ms)
    return () => clearInterval(interval)
  }
}
