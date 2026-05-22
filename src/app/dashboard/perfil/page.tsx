import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PerfilForm from './PerfilForm'

export default async function PerfilPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const currentNombre =
    (user.user_metadata?.nombre as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split('@')[0] ??
    ''

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-[22px] font-bold text-gray-900">Mi perfil</h1>
        <p className="text-sm text-gray-500 mt-0.5">{user.email}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
          Información personal
        </h2>
        <PerfilForm currentNombre={currentNombre} />
      </div>
    </main>
  )
}
