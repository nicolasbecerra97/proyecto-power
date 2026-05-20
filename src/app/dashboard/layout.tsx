import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import LogoutButton from './_components/LogoutButton'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const displayName =
    (user?.user_metadata?.nombre as string | undefined) ??
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split('@')[0] ??
    'Gino'

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-navbar border-b border-white/10 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Brand + Nav */}
            <div className="flex items-center gap-5">
              <Link href="/dashboard" className="shrink-0">
                <div className="bg-white rounded-lg px-2 py-1">
                  <Image
                    src="/images/logoGinoNutricion.png"
                    alt="Gino Nutrición"
                    width={110}
                    height={36}
                    className="h-9 w-auto object-contain"
                    priority
                  />
                </div>
              </Link>
              <nav className="flex items-center gap-0.5">
                <Link
                  href="/dashboard"
                  className="px-3 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  Inicio
                </Link>
                <Link
                  href="/dashboard/pacientes"
                  className="px-3 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  Pacientes
                </Link>
                <Link
                  href="/dashboard/alimentos"
                  className="px-3 py-1.5 text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  Alimentos
                </Link>
              </nav>
            </div>

            {/* User */}
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/perfil"
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                title="Mi perfil"
              >
                <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <span className="text-white text-xs font-semibold">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-gray-300 hidden sm:block">{displayName}</span>
              </Link>
              <div className="w-px h-4 bg-white/20" />
              <LogoutButton />
            </div>
          </div>
        </div>
      </header>

      {children}
    </div>
  )
}
