import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AlimentosTable from './AlimentosTable'
import AlimentosFiltros from './AlimentosFiltros'
import type { AlimentoDB } from './AlimentosTable'

type SearchParams = { buscar?: string; categoria?: string; estado?: string }

export default async function AlimentosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const { buscar, categoria, estado = 'activos' } = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/')

  let query = supabase
    .from('alimentos')
    .select(
      'id, nombre, marca, categoria, calorias_100g, proteinas_100g, carbohidratos_100g, grasas_100g, fibra_100g, equivalencia_comun, verificado, fuente, activo'
    )
    .order('nombre')

  if (estado === 'activos') query = query.eq('activo', true)
  else if (estado === 'inactivos') query = query.eq('activo', false)

  if (buscar) {
    query = query.or(`nombre.ilike.%${buscar}%,marca.ilike.%${buscar}%`)
  }
  if (categoria && categoria !== 'todas') {
    query = query.eq('categoria', categoria)
  }

  const { data, error } = await query
  const alimentos = (data ?? []) as AlimentoDB[]
  const total = alimentos.length

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gray-900">Alimentos</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total} resultado{total !== 1 ? 's' : ''}
            {buscar ? ` para "${buscar}"` : ''}
          </p>
        </div>
        <Link
          href="/dashboard/alimentos/nuevo"
          className="flex items-center gap-1.5 bg-[#27AE60] hover:bg-[#219A52] text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-btn-green"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo alimento
        </Link>
      </div>

      {/* Search + filter */}
      <AlimentosFiltros
        initialBuscar={buscar}
        initialCategoria={categoria}
        initialEstado={estado}
      />

      {/* Results */}
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl px-6 py-4 text-sm text-red-700">
          Error al cargar los alimentos. Revisá la conexión e intentá nuevamente.
        </div>
      ) : total === 0 ? (
        <div className="text-center py-20">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-1">
            {buscar ? 'Sin resultados' : 'Todavía no hay alimentos'}
          </p>
          <p className="text-sm text-gray-400 mb-4">
            {buscar
              ? `No se encontró "${buscar}"`
              : estado === 'inactivos'
              ? 'No hay alimentos inactivos'
              : 'Cargá tu primer alimento con el botón de arriba'}
          </p>
        </div>
      ) : (
        <AlimentosTable initialAlimentos={alimentos} />
      )}
    </main>
  )
}
