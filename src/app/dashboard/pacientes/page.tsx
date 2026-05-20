import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PacientesFiltros from './PacientesFiltros'
import PacientesTable from './PacientesTable'
import type { PacienteRow } from './PacientesTable'

export default async function PacientesPage({
  searchParams,
}: {
  searchParams: Promise<{ buscar?: string; estado?: string }>
}) {
  const { buscar, estado } = await searchParams

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  let query = supabase
    .from('pacientes')
    .select(
      'id, nombre, email, telefono, fecha_nacimiento, talla_cm, objetivo, objetivo_especifico, dias_entrenamiento, horario_entrenamiento, notas, estado, creado_en'
    )
    .order('nombre')

  if (buscar) query = query.ilike('nombre', `%${buscar}%`)
  if (estado && estado !== 'todos') query = query.eq('estado', estado)

  const { data, error } = await query
  const pacientes = (data ?? []) as PacienteRow[]
  const total = pacientes.length

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Pacientes</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {total} resultado{total !== 1 ? 's' : ''}
            {buscar ? ` para "${buscar}"` : ''}
          </p>
        </div>
        <Link
          href="/dashboard/pacientes/nuevo"
          className="flex items-center gap-1.5 bg-[#27AE60] hover:bg-[#219A52] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo paciente
        </Link>
      </div>

      {/* Search + filter */}
      <PacientesFiltros initialBuscar={buscar} initialEstado={estado ?? 'todos'} />

      {/* Results */}
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl px-6 py-4 text-sm text-red-700">
          Error al cargar los pacientes. Revisá la conexión e intentá nuevamente.
        </div>
      ) : total === 0 ? (
        <div className="text-center py-20">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-1">
            {buscar ? 'No se encontraron pacientes' : 'Todavía no hay pacientes'}
          </p>
          <p className="text-sm text-gray-400 mb-4">
            {buscar ? `No hay resultados para "${buscar}"` : 'Empezá cargando tu primer paciente'}
          </p>
          {!buscar && (
            <Link
              href="/dashboard/pacientes/nuevo"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary-dark font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Agregar paciente
            </Link>
          )}
        </div>
      ) : (
        <PacientesTable initialPacientes={pacientes} />
      )}
    </main>
  )
}
