import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const TONES = {
  success: "bg-green-500/20 text-green-400",
  info: "bg-blue-500/20 text-blue-300",
  error: "bg-red-500/20 text-red-400",
}

interface AuthMessageProps {
  icon: LucideIcon
  tone: keyof typeof TONES
  title: string
  description: React.ReactNode
  children?: React.ReactNode
}

/** Tarjeta centrada para los avisos del registro, con el mismo aspecto que el login. */
export function AuthMessage({ icon: Icon, tone, title, description, children }: AuthMessageProps) {
  return (
    <main className="relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden bg-[#0a0a0a] theme-midnight">
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: "linear-gradient(135deg, rgba(var(--theme-bg-start), 0.9) 0%, rgba(var(--theme-bg-end), 1) 100%)",
          backgroundColor: "rgb(var(--theme-bg-end))",
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl shadow-2xl glass-panel border border-border/40 p-8 sm:p-10 text-center">
        <img src="/logo.png" alt="Tempo" className="w-14 h-auto mx-auto mb-8" />

        <div className={cn("w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6", TONES[tone])}>
          <Icon size={32} />
        </div>

        <h1 className="text-3xl font-bold text-foreground mb-3">{title}</h1>
        <div className="text-base text-muted-foreground space-y-3">{description}</div>

        {children && <div className="pt-8 space-y-5">{children}</div>}
      </div>
    </main>
  )
}
