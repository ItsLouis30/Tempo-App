import Link from "next/link"
import { MailCheck } from "lucide-react"
import { AuthMessage } from "@/components/auth/auth-message"

export default function Page() {
  return (
    <AuthMessage
      icon={MailCheck}
      tone="info"
      title="Falta un paso: revisa tu correo"
      description={
        <>
          <p>Te enviamos un enlace para activar tu cuenta. Ábrelo y podrás entrar a Tempo.</p>
          <p className="text-sm">¿No lo ves? Espera un par de minutos y mira en la carpeta de spam.</p>
        </>
      }
    >
      <Link
        href="/auth/login"
        className="inline-block text-sm font-semibold text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
      >
        Ya la activé, iniciar sesión
      </Link>
    </AuthMessage>
  )
}
