"use client"

import { useState } from "react"
import Image from "next/image"
import { LayoutGrid, Sun } from "lucide-react"

const VIEWS = [
  {
    id: "hoy",
    label: "Hoy",
    icon: Sun,
    src: "/screenshots/vista-hoy.png",
    alt: "Vista Hoy de Tempo, con las tareas atrasadas, las de hoy y las próximas",
  },
  {
    id: "kanban",
    label: "Kanban",
    icon: LayoutGrid,
    src: "/screenshots/vista-kanban.png",
    alt: "Vista Kanban de Tempo, con una columna de tareas pendientes y otra de completadas",
  },
]

/** Capturas del panel en la portada, con un selector para cambiar de vista. */
export function HeroScreenshots() {
  const [active, setActive] = useState("hoy")

  return (
    <>
      <div role="group" aria-label="Vista del panel" className="mx-auto mb-5 flex w-fit gap-1 rounded-full border border-white/10 bg-white/5 p-1">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            onClick={() => setActive(id)}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
              active === id ? "bg-white text-[#18181B]" : "text-white/70 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div
        className="glass-panel p-2 md:p-4 rounded-2xl md:rounded-[2rem] border border-white/10 shadow-2xl relative z-10"
        style={{
          maskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
        }}
      >
        <div className="bg-[#121214] rounded-xl md:rounded-[1.5rem] border border-white/5 overflow-hidden aspect-[16/10] relative">
          {VIEWS.map(({ id, src, alt }) => (
            <Image
              key={id}
              src={src}
              alt={alt}
              fill
              priority={id === "hoy"}
              sizes="(min-width: 1200px) 1100px, 95vw"
              aria-hidden={active !== id}
              className={`object-cover object-top transition-opacity duration-300 motion-reduce:transition-none ${active === id ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
      </div>
    </>
  )
}
