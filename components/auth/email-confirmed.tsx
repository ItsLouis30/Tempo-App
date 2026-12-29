"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { CheckCircle2, Link2Off, Loader2 } from "lucide-react"
import { AuthMessage } from "@/components/auth/auth-message"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

type Status = "checking" | "signed-in" | "confirmed" | "invalid"

/** Aquí llega quien pulsa el enlace del correo de registro. */
export function EmailConfirmed() {
  const [status, setStatus] = useState<Status>("checking")
  const router = useRouter()

  useEffect(() => {
    let active = true

    // Supabase añade a la dirección `code` si el correo quedó confirmado, o `error` si no.
    // Hay que leerlo antes de crear el cliente, que lo borra al abrir la sesión.
    const query = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const failed = query.has("error") || hash.has("error")
    const confirmed = query.has("code")

    const finish = (hasSession: boolean) => {
      if (!active) return
      if (hasSession) setStatus("signed-in")
      else if (failed) setStatus("invalid")
      // Correo abierto en otro navegador: la cuenta está activa, pero hay que iniciar sesión
      else if (confirmed) setStatus("confirmed")
      else router.replace("/auth/login")
    }

    createClient()
      .auth.getSession()
      .then(({ data }) => finish(data.session !== null))
      .catch(() => finish(false))

    return () => {
      active = false
    }
  }, [router])

  if (status === "checking") {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-[#0a0a0a] text-white/70" role="status">
        <Loader2 className="w-6 h-6 animate-spin mr-3" />
        Activando tu cuenta...
      </main>
    )
  }

  if (status === "invalid") {
    return (
      <AuthMessage
        icon={Link2Off}
        tone="error"
        title="Este enlace ya se usó o caducó"
        description={
          <p>Es posible que tu cuenta ya esté activa. Prueba a iniciar sesión antes de registrarte otra vez.</p>
        }
      >
        <Button asChild className="w-full h-12 text-lg rounded-xl shadow-md">
          <Link href="/auth/login">Iniciar sesión</Link>
        </Button>
        <Link
          href="/auth/sign-up"
          className="inline-block text-sm font-semibold text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
        >
          Volver a registrarme
        </Link>
      </AuthMessage>
    )
  }

  const signedIn = status === "signed-in"

  return (
    <AuthMessage
      icon={CheckCircle2}
      tone="success"
      title="¡Cuenta activada!"
      description={
        <p>
          {signedIn
            ? "Tu correo está confirmado. Ya puedes empezar a apuntar tus tareas."
            : "Tu correo está confirmado. Inicia sesión para empezar a apuntar tus tareas."}
        </p>
      }
    >
      <Button asChild className="w-full h-12 text-lg rounded-xl shadow-md">
        <Link href={signedIn ? "/dashboard" : "/auth/login"}>{signedIn ? "Entrar a Tempo" : "Iniciar sesión"}</Link>
      </Button>
    </AuthMessage>
  )
}
