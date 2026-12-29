"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, CalendarDays, ChartColumn } from "lucide-react"

const LINKS = [
  { href: "/dashboard", label: "Inicio", icon: Home },
  { href: "/dashboard/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/dashboard/estadisticas", label: "Estadísticas", icon: ChartColumn },
]

export function TopNav() {
  const pathname = usePathname()

  return (
    <nav className="flex items-center gap-1 bg-black/30 backdrop-blur-md rounded-full p-1 border border-white/10 shadow-lg">
      {LINKS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-label={label}
          className={`flex items-center justify-center gap-2 text-sm font-medium w-10 h-10 xl:w-auto xl:h-auto xl:px-5 xl:py-1.5 rounded-full transition-all ${
            pathname === href
              ? "bg-white text-black shadow-sm"
              : "text-white/70 hover:text-white hover:bg-white/10"
          }`}
        >
          <Icon className="w-4 h-4" />
          <span className="hidden xl:inline">{label}</span>
        </Link>
      ))}
    </nav>
  )
}
