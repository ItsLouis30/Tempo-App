// En Vercel, el dominio de siempre; VERCEL_URL cambia con cada despliegue
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL

export const SITE_URL = host ? `https://${host}` : "http://localhost:3000"
