import type { Metadata } from "next"
import { EmailConfirmed } from "@/components/auth/email-confirmed"

export const metadata: Metadata = {
  title: "Cuenta activada",
  robots: { index: false },
}

export default function Page() {
  return <EmailConfirmed />
}
