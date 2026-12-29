import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Bell } from "lucide-react"
import { parseAvatar } from "@/lib/avatar"
import { UserMenu } from "@/components/header/user-menu"
import { MusicButton } from "@/components/music/music-button"
import Image from "next/image" 
import { NotificationsPanel } from "@/components/notifications/notifications-panel"
import { TopNav } from "@/components/header/top-nav"
import { ThemeSelector } from "@/components/theme/theme-selector"
import { ShareButton } from "@/components/header/share-button"
import { MobileMenu } from "@/components/header/mobile-menu"
import { MobileShareButton } from "@/components/mobile/mobile-share-button"
import { MobileThemeSelector } from "@/components/mobile/mobile-theme-selector"
import { MobileNotificationsPanel } from "@/components/mobile/mobile-notifications-panel"

async function getHeaderData() {
  
  const supabase = await createClient()

  // getClaims comprueba la firma de la sesión sin preguntar a Supabase en cada visita
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims.sub

  if (!userId) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("full_name, avatar_url").eq("id", userId).single()

  const fullName = profile?.full_name || "Usuario"
  
  return { fullName, avatar: parseAvatar(profile?.avatar_url), userId }
}

export async function MainHeader() {
  const { fullName, avatar, userId } = await getHeaderData()

  return (
    <header className="sticky top-0 z-50 w-full pt-4">
      <div className="flex h-14 items-center justify-between px-6 md:px-12 relative w-full">
        {/* Left side - Logo */}
        <div className="flex items-center">
          <Link href="/dashboard" className="flex items-center gap-2 group hover:drop-shadow-[0_0_12px_rgba(255,255,255,0.7)] transition-all">
            <Image src="/logo.png" alt="Tempo" width={36} height={36} className="transition-transform duration-300 ease-out group-hover:scale-110" />
            <span className="hidden sm:inline font-bold text-lg drop-shadow-md text-white tracking-wide">
              Tempo
            </span>
          </Link>
        </div>

        {/* Center - Navigation (Floating Pill) */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center">
          <TopNav />
        </div>

        {/* Right side - Desktop Actions */}
        <div className="hidden md:flex items-center gap-4">
          <ShareButton userId={userId} />
          <ThemeSelector />
          <MusicButton />
          <NotificationsPanel userId={userId} />
          <UserMenu fullName={fullName} avatar={avatar} />
        </div>

        {/* Right side - Mobile Menu */}
        <div className="flex md:hidden items-center gap-2">
          <MobileMenu>
            <MobileShareButton userId={userId} />
            <MobileThemeSelector />
            <MusicButton />
            <MobileNotificationsPanel userId={userId} />
            <UserMenu fullName={fullName} avatar={avatar} />
          </MobileMenu>
        </div>
      </div>
    </header>
  )
}
