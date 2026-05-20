'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { categorias } from './constants'

export default function AlimentosFiltros({
  initialBuscar = '',
  initialCategoria = 'todas',
  initialEstado = 'activos',
}: {
  initialBuscar?: string
  initialCategoria?: string
  initialEstado?: string
}) {
  const router = useRouter()
  const [buscar, setBuscar] = useState(initialBuscar)
  const [categoria, setCategoria] = useState(initialCategoria)
  const [estado, setEstado] = useState(initialEstado)
  const isFirstRender = useRef(true)

  function buildUrl(b: string, c: string, e: string) {
    const params = new URLSearchParams()
    if (b) params.set('buscar', b)
    if (c && c !== 'todas') params.set('categoria', c)
    if (e && e !== 'activos') params.set('estado', e)
    const qs = params.toString()
    return `/dashboard/alimentos${qs ? `?${qs}` : ''}`
  }

  // Debounced text search — skip the initial mount
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const timer = setTimeout(() => {
      router.replace(buildUrl(buscar, categoria, estado))
    }, 300)
    return () => clearTimeout(timer)
  }, [buscar]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleCategoria(value: string) {
    setCategoria(value)
    router.replace(buildUrl(buscar, value, estado))
  }

  function handleEstado(value: string) {
    setEstado(value)
    router.replace(buildUrl(buscar, categoria, value))
  }

  function handleLimpiar() {
    setBuscar('')
    setCategoria('todas')
    setEstado('activos')
    router.replace('/dashboard/alimentos')
  }

  const hasFilters = !!(buscar || (categoria && categoria !== 'todas') || estado !== 'activos')

  const selectCls =
    'text-sm text-gray-900 border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#27AE60]/30 focus:border-[#27AE60] bg-white'

  return (
    <div className="flex flex-wrap gap-3 mb-6">
      {/* Buscador */}
      <div className="relative flex-1 min-w-[180px] max-w-sm">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar por nombre o marca..."
          className="w-full pl-9 pr-4 py-2.5 text-sm text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#27AE60]/30 focus:border-[#27AE60]"
        />
      </div>

      <select value={categoria} onChange={(e) => handleCategoria(e.target.value)} className={selectCls}>
        <option value="todas">Todas las categorías</option>
        {categorias.map((c) => (
          <option key={c} value={c}>
            {c.charAt(0).toUpperCase() + c.slice(1)}
          </option>
        ))}
      </select>

      <select value={estado} onChange={(e) => handleEstado(e.target.value)} className={selectCls}>
        <option value="activos">Solo activos</option>
        <option value="inactivos">Solo inactivos</option>
        <option value="todos">Todos</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          onClick={handleLimpiar}
          className="text-sm text-gray-400 hover:text-gray-700 px-3 py-2.5 transition-colors"
        >
          Limpiar
        </button>
      )}
    </div>
  )
}
