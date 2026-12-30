import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Tempo - Organizador de Tareas y Productividad",
    template: "%s | Tempo"
  },
  description: "Organizador de tareas que entiende las fechas que escribes. Con vista de hoy, subtareas, tareas repetitivas, calendario, Pomodoro y música para concentrarte.",
  keywords: ["productividad", "organizador", "tareas", "pomodoro", "calendario", "todo list", "gestión de tiempo", "focus", "estudio"],
  authors: [{ name: "ItsLouis30", url: "https://github.com/ItsLouis30" }],
  creator: "ItsLouis30",
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: SITE_URL,
    title: "Tempo - Organizador de Tareas y Productividad",
    description: "Escribe tus tareas como las piensas. Tempo entiende la fecha y te muestra qué toca hoy.",
    siteName: "Tempo",
    images: ["/screenshots/dashboard-hoy.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tempo - Organizador de Tareas y Productividad",
    description: "Escribe tus tareas como las piensas. Tempo entiende la fecha y te muestra qué toca hoy.",
    creator: "@ItsLouis30",
    images: ["/screenshots/dashboard-hoy.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
