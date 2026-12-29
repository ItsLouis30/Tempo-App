/**
 * Genera el token de un tablero compartido con 128 bits de aleatoriedad
 * criptográfica. El token es lo único que protege el tablero, así que no debe
 * poder adivinarse (no usar Math.random ni la fecha).
 *
 * Se usa getRandomValues en vez de randomUUID porque también funciona fuera de
 * HTTPS, por ejemplo al probar desde el móvil en la red local.
 */
export function generateShareToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  return `tempo-${hex}`
}
