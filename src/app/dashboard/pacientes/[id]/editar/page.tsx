import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import EditarPacienteForm from './EditarPacienteForm'
import type { PacienteEditable } from './EditarPacienteForm'

export default async function EditarPacientePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: paciente } = await supabase
    .from('pacientes')
    .select(
      'id, nombre, email, telefono, fecha_nacimiento, talla_cm, objetivo, objetivo_especifico, dias_entrenamiento, horario_entrenamiento, notas, es_competidor'
    )
    .eq('id', id)
    .single<PacienteEditable>()

  if (!paciente) redirect('/dashboard/pacientes')

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Link
          href={`/dashboard/pacientes/${id}`}
          className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Volver"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>
        <div>
          <h1 className="text-[22px] font-bold text-gray-900">Editar paciente</h1>
          <p className="text-sm text-gray-500 mt-0.5">{paciente.nombre}</p>
        </div>
      </div>

      <EditarPacienteForm paciente={paciente} />
    </main>
  )
}
