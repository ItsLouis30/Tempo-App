"use client"

import type React from "react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { CheckCircle2, Circle, Eye, EyeOff, KeyRound, Link2Off, ListChecks, ShieldCheck } from "lucide-react"

type LinkStatus = "checking" | "valid" | "invalid"

// Los mismos requisitos que al crear la cuenta.
const REQUIREMENTS = [
  { text: "Mínimo 8 caracteres", test: (value: string) => value.length >= 8 },
  { text: "Una letra mayúscula", test: (value: string) => /[A-Z]/.test(value) },
  { text: "Un número", test: (value: string) => /[0-9]/.test(value) },
  { text: "Un carácter especial", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
]

const ERROR_MESSAGES: Record<string, string> = {
  same_password: "La nueva contraseña debe ser distinta de la anterior.",
  weak_password: "Esa contraseña es demasiado débil. Prueba con otra más larga.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos y vuelve a probar.",
}

const TIPS = [
  { icon: KeyRound, title: "Elige una clave nueva", text: "Que sea distinta de la que usabas antes." },
  { icon: ListChecks, title: "Cumple los requisitos", text: "Verás cómo se marcan mientras escribes." },
  { icon: ShieldCheck, title: "Y listo", text: "Entrarás directo a tu tablero al guardarla." },
]

function PasswordInput({
  id,
  placeholder,
  value,
  onChange,
}: {
  id: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        placeholder={placeholder}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-background/50 h-12 backdrop-blur-sm pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
      >
        {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  )
}

export function UpdatePasswordForm({ className, ...props }: React.ComponentPropsWithoutRef<"div">) {
  const [linkStatus, setLinkStatus] = useState<LinkStatus>("checking")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const strength = REQUIREMENTS.filter(({ test }) => test(password)).length

  // El enlace del correo abre una sesión. Sin ella no se puede cambiar la clave, así
  // que se avisa al entrar y no después de haber escrito la contraseña.
  useEffect(() => {
    let active = true

    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (active) setLinkStatus(data.session ? "valid" : "invalid")
      })
      .catch(() => {
        if (active) setLinkStatus("invalid")
      })

    return () => {
      active = false
    }
  }, [])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (strength < REQUIREMENTS.length) {
      setError("La contraseña no cumple con todos los requisitos")
      return
    }

    if (password !== repeatPassword) {
      setError("Las contraseñas no coinciden")
      return
    }

    setIsLoading(true)

    try {
      const { error } = await createClient().auth.updateUser({ password })

      if (!error) {
        router.push("/dashboard")
        return
      }

      if (error.name === "AuthSessionMissingError" || error.code === "session_not_found") {
        setLinkStatus("invalid")
      } else {
        setError(ERROR_MESSAGES[error.code ?? ""] ?? "No se pudo guardar la contraseña. Inténtalo de nuevo.")
      }
    } catch {
      setError("No se pudo guardar la contraseña. Inténtalo de nuevo.")
    }

    setIsLoading(false)
  }

  return (
    <div
      className={cn(
        "relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden bg-[#0a0a0a] theme-midnight",
        className
      )}
      {...props}
    >
      {/* Fondo degradado igual al del Dashboard (Shared Board) */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: "linear-gradient(135deg, rgba(var(--theme-bg-start), 0.9) 0%, rgba(var(--theme-bg-end), 1) 100%)",
          backgroundColor: "rgb(var(--theme-bg-end))"
        }}
      />
      {/* CARD CONTENEDORA (Glassmorphic) */}
      <div className="relative z-10 flex w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl glass-panel border border-border/40">

        {/* Panel izquierdo - Bienvenida */}
        <div className="hidden md:flex w-1/2 bg-transparent flex-col items-center justify-center p-12 border-r border-border/40">
          <div className="max-w-sm w-full flex flex-col h-full justify-between">
            <div>
              <div className="mb-4 inline-block">
                <img
                  src="/logo.png"
                  alt="Tempo Logo"
                  className="w-20 h-auto transition-transform duration-300 hover:scale-110 hover:rotate-3"
                />
              </div>

              <h1 className="text-4xl font-bold mb-1 text-foreground drop-shadow-lg">
                Recupera tu acceso
              </h1>
              <p className="text-lg text-muted-foreground drop-shadow-md mb-8">
                Crea una contraseña nueva para tu cuenta
              </p>
            </div>

            <div className="space-y-4">
              {TIPS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-4">
                  <Icon className="w-7 h-7 text-muted-foreground mt-1" />
                  <div>
                    <p className="font-semibold text-foreground">{title}</p>
                    <p className="text-sm text-muted-foreground">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel derecho - Formulario */}
        <div className="w-full md:w-1/2 bg-transparent p-6 sm:p-10 lg:p-12 pt-12 sm:pt-16 relative flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto space-y-8">

            {/* Identidad Móvil */}
            <div className="md:hidden flex flex-col items-center justify-center mb-2">
              <img
                src="/logo.png"
                alt="Tempo Logo"
                className="w-16 h-auto mb-3 drop-shadow-md"
              />
              <h1 className="text-xl font-bold text-foreground tracking-wide">Tempo</h1>
            </div>

            {linkStatus === "invalid" ? (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Link2Off size={32} />
                </div>
                <h2 className="text-3xl font-bold text-foreground">
                  Este enlace ya no sirve
                </h2>
                <p className="text-base text-muted-foreground">
                  Puede que haya caducado o que ya lo hayas usado. Pide uno nuevo y ábrelo en este mismo navegador.
                </p>
                <div className="pt-4 space-y-5">
                  <Button asChild className="w-full h-12 text-lg rounded-xl shadow-md">
                    <Link href="/auth/forgot-password">Pedir otro enlace</Link>
                  </Button>
                  <Link
                    href="/auth/login"
                    className="inline-block text-sm font-semibold text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                  >
                    ← Volver a iniciar sesión
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center">
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground mb-3">
                    Nueva contraseña
                  </h2>
                  <p className="text-sm sm:text-base text-muted-foreground">
                    Escríbela dos veces para confirmarla.
                  </p>
                </div>

                <form onSubmit={handleUpdatePassword} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-foreground text-lg">
                      Contraseña
                    </Label>
                    <PasswordInput
                      id="password"
                      placeholder="Crea una contraseña"
                      value={password}
                      onChange={setPassword}
                    />

                    <div className="pt-2">
                      <div className="flex gap-1">
                        {REQUIREMENTS.map(({ text }, index) => (
                          <div
                            key={text}
                            className={cn(
                              "h-1.5 w-full rounded-full transition-colors duration-300",
                              strength <= index
                                ? "bg-white/10"
                                : strength <= 2
                                  ? "bg-red-500"
                                  : strength === 3
                                    ? "bg-yellow-500"
                                    : "bg-green-500"
                            )}
                          />
                        ))}
                      </div>
                      <ul className="mt-3 space-y-2 text-sm">
                        {REQUIREMENTS.map(({ text, test }) => {
                          const fulfilled = test(password)
                          const Icon = fulfilled ? CheckCircle2 : Circle

                          return (
                            <li
                              key={text}
                              className={cn(
                                "flex items-center gap-2 transition-colors duration-300",
                                fulfilled ? "text-green-400" : "text-white/40"
                              )}
                            >
                              <Icon className="w-4 h-4" />
                              <span>{text}</span>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="repeat-password" className="text-foreground text-lg">
                      Repetir contraseña
                    </Label>
                    <PasswordInput
                      id="repeat-password"
                      placeholder="Repite tu contraseña"
                      value={repeatPassword}
                      onChange={setRepeatPassword}
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-sm text-red-400 text-center">{error}</p>
                  )}

                  <Button
                    type="submit"
                    className="w-full h-12 text-lg rounded-xl shadow-md"
                    disabled={isLoading || linkStatus === "checking"}
                  >
                    {isLoading ? "Guardando..." : "Guardar contraseña"}
                  </Button>
                </form>
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}
