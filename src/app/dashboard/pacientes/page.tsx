import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PacientesFiltros from './PacientesFiltros'
import PacientesTable from './PacientesTable'
import type { PacienteRow } from './PacientesTable'
import { calcSemaforo, calcPctPorBajar } from '@/lib/semaforo'

export default async function PacientesPage({
  searchParams,
}: {
  searchParams: Promise<{ buscar?: string; estado?: string; competidor?: string; ordenar?: string }>
}) {
  const { buscar, estado, competidor, ordenar } = await searchParams

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  let query = supabase
    .from('pacientes')
    .select(
      'id, nombre, email, telefono, fecha_nacimiento, talla_cm, objetivo, objetivo_especifico, dias_entrenamiento, horario_entrenamiento, notas, estado, creado_en, es_competidor'
    )
    .order('nombre')

  if (buscar) query = query.ilike('nombre', `%${buscar}%`)
  if (estado && estado !== 'todos') query = query.eq('estado', estado)
  if (competidor === 'si') query = query.eq('es_competidor', true)
  if (competidor === 'no') query = query.eq('es_competidor', false)

  const { data, error } = await query
  let pacientes = (data ?? []) as PacienteRow[]

  // ── Enrich competitors with semaphore data ──────────────────────────────────
  const competidorIds = pacientes.filter(p => p.es_competidor).map(p => p.id)
  if (competidorIds.length > 0) {
    const today = new Date().toISOString().slice(0, 10)
    const [{ data: comps }, { data: pesos }] = await Promise.all([
      supabase
        .from('competencias')
        .select('paciente_id, torneo, fecha_pesaje, categoria_peso')
        .in('paciente_id', competidorIds)
        .eq('estado', 'activa')
        .eq('activo', true)
        .gte('fecha_pesaje', today)
        .order('fecha_pesaje', { ascending: true }),
      supabase
        .from('registros_peso')
        .select('paciente_id, peso_kg')
        .in('paciente_id', competidorIds)
        .eq('activo', true)
        .order('fecha', { ascending: false }),
    ])

    type CompRow = { paciente_id: string; torneo: string; fecha_pesaje: string; categoria_peso: number }
    type PesoRow = { paciente_id: string; peso_kg: number }

    const compMap = new Map<string, CompRow>()
    for (const c of (comps ?? []) as CompRow[]) {
      if (!compMap.has(c.paciente_id)) compMap.set(c.paciente_id, c)
    }
    const pesoMap = new Map<string, number>()
    for (const p of (pesos ?? []) as PesoRow[]) {
      if (!pesoMap.has(p.paciente_id)) pesoMap.set(p.paciente_id, p.peso_kg)
    }

    pacientes = pacientes.map(p => {
      if (!p.es_competidor) return p
      const comp = compMap.get(p.id) ?? null
      const peso = pesoMap.get(p.id) ?? null
      if (!comp || peso === null) return p
      const color = calcSemaforo(peso, comp.categoria_peso)
      const pct = calcPctPorBajar(peso, comp.categoria_peso)
      return {
        ...p,
        _semaforo: color,
        _pct: pct,
        _pesoActual: peso,
        _categoria_peso: comp.categoria_peso,
        _kg: parseFloat((peso - comp.categoria_peso).toFixed(3)),
        _torneo: comp.torneo,
        _fecha_pesaje: comp.fecha_pesaje,
      }
    })
  }

  // ── Sort by pesaje date ─────────────────────────────────────────────────────
  if (ordenar === 'pesaje') {
    pacientes = [...pacientes].sort((a, b) => {
      const aDate = a._fecha_pesaje ?? '9999-12-31'
      const bDate = b._fecha_pesaje ?? '9999-12-31'
      if (aDate === bDate) return a.nombre.localeCompare(b.nombre)
      return aDate.localeCompare(bDate)
    })
  }

  const total = pacientes.length

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gray-900">Pacientes</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total} resultado{total !== 1 ? 's' : ''}
            {buscar ? ` para "${buscar}"` : ''}
          </p>
        </div>
        <Link
          href="/dashboard/pacientes/nuevo"
          className="flex items-center gap-1.5 bg-[#27AE60] hover:bg-[#219A52] text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-btn-green"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo paciente
        </Link>
      </div>

      {/* Filters */}
      <PacientesFiltros
        initialBuscar={buscar}
        initialEstado={estado ?? 'todos'}
        initialCompetidor={competidor ?? 'todos'}
        initialOrdenar={ordenar ?? 'nombre'}
      />

      {/* Results */}
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl px-6 py-4 text-sm text-red-700">
          Error al cargar los pacientes. Revisá la conexión e intentá nuevamente.
        </div>
      ) : total === 0 ? (
        <div className="text-center py-20">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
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
