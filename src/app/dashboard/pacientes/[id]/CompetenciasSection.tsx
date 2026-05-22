import { createClient } from '@/lib/supabase/server'
import CompetenciaPanel from './CompetenciaPanel'
import CompetenciaForm from './CompetenciaForm'

type CompetenciaRow = {
  id: string
  torneo: string
  fecha_pesaje: string
  categoria_peso: number
  estado: string
  notas: string | null
}

type RegistroLigero = { fecha: string; peso_kg: number }

function calcVelocidadReciente(registros: RegistroLigero[]): number | null {
  if (registros.length < 2) return null
  const newest = registros[0]
  const oldest = registros[registros.length - 1]
  const days = (new Date(newest.fecha + 'T12:00:00').getTime() - new Date(oldest.fecha + 'T12:00:00').getTime()) / (1000 * 60 * 60 * 24)
  if (days < 3) return null
  return parseFloat(((newest.peso_kg - oldest.peso_kg) / (days / 7)).toFixed(2))
}

function formatFecha(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

export default async function CompetenciasSection({
  pacienteId,
  esCompetidor,
  ultimoPeso,
}: {
  pacienteId: string
  esCompetidor: boolean
  ultimoPeso: number | null
}) {
  if (!esCompetidor) {
    return (
      <div className="px-6 py-8 flex flex-col items-center text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <p className="text-sm text-gray-400">Este paciente no está marcado como competidor.</p>
        <p className="text-xs text-gray-300 mt-1">Habilitá esta opción en Editar paciente para gestionar competencias.</p>
      </div>
    )
  }

  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)

  const [{ data: competencias }, { data: registros }] = await Promise.all([
    supabase
      .from('competencias')
      .select('id, torneo, fecha_pesaje, categoria_peso, estado, notas')
      .eq('paciente_id', pacienteId)
      .eq('activo', true)
      .order('fecha_pesaje', { ascending: false })
      .returns<CompetenciaRow[]>(),
    supabase
      .from('registros_peso')
      .select('fecha, peso_kg')
      .eq('paciente_id', pacienteId)
      .eq('activo', true)
      .order('fecha', { ascending: false })
      .limit(8)
      .returns<RegistroLigero[]>(),
  ])

  const lista = competencias ?? []
  const activa = lista.find(c => c.estado === 'activa' && c.fecha_pesaje >= today) ?? null
  const historial = lista.filter(c => c.estado === 'completada')
  const velocidadReciente = calcVelocidadReciente(registros ?? [])

  return (
    <div className="divide-y divide-gray-50">
      {/* Active competition panel */}
      {activa ? (
        <div className="px-6 py-5">
          {ultimoPeso !== null ? (
            <CompetenciaPanel
              competencia={activa}
              pesoActual={ultimoPeso}
              velocidadReciente={velocidadReciente}
            />
          ) : (
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-100 rounded-lg">
              <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-amber-800">{activa.torneo}</p>
                <p className="text-xs text-amber-600 mt-0.5">Registrá un peso para ver las métricas de preparación.</p>
              </div>
            </div>
          )}
        </div>
      ) : lista.length > 0 ? (
        <div className="px-6 py-4 text-sm text-gray-400 italic">
          No hay competencia activa con fecha futura.
        </div>
      ) : null}

      {/* New competition form */}
      <div className="px-6 py-5">
        <CompetenciaForm pacienteId={pacienteId} />
      </div>

      {/* History */}
      {historial.length > 0 && (
        <div className="px-6 py-5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Competencias anteriores
          </p>
          <div className="divide-y divide-gray-50">
            {historial.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-700 truncate">{c.torneo}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatFecha(c.fecha_pesaje)} · Cat. {c.categoria_peso}kg
                    {c.notas ? ` · ${c.notas}` : ''}
                  </p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-400 shrink-0">
                  completada
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!activa && historial.length === 0 && (
        <div className="px-6 pb-6 text-center">
          <p className="text-sm text-gray-300">Sin competencias registradas aún.</p>
        </div>
      )}
    </div>
  )
}
