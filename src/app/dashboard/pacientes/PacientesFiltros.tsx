'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function PacientesFiltros({
  initialBuscar = '',
  initialEstado = 'todos',
  initialCompetidor = 'todos',
  initialOrdenar = 'nombre',
}: {
  initialBuscar?: string
  initialEstado?: string
  initialCompetidor?: string
  initialOrdenar?: string
}) {
  const router = useRouter()
  const [buscar, setBuscar] = useState(initialBuscar)
  const [estado, setEstado] = useState(initialEstado)
  const [competidor, setCompetidor] = useState(initialCompetidor)
  const [ordenar, setOrdenar] = useState(initialOrdenar)
  const isFirstRender = useRef(true)

  function buildUrl(b: string, e: string, c: string, o: string) {
    const params = new URLSearchParams()
    if (b) params.set('buscar', b)
    if (e && e !== 'todos') params.set('estado', e)
    if (c && c !== 'todos') params.set('competidor', c)
    if (o && o !== 'nombre') params.set('ordenar', o)
    const qs = params.toString()
    return `/dashboard/pacientes${qs ? `?${qs}` : ''}`
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const timer = setTimeout(() => {
      router.replace(buildUrl(buscar, estado, competidor, ordenar))
    }, 300)
    return () => clearTimeout(timer)
  }, [buscar]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleEstado(value: string) {
    setEstado(value)
    router.replace(buildUrl(buscar, value, competidor, ordenar))
  }

  function handleCompetidor(value: string) {
    setCompetidor(value)
    router.replace(buildUrl(buscar, estado, value, ordenar))
  }

  function handleOrdenar(value: string) {
    setOrdenar(value)
    router.replace(buildUrl(buscar, estado, competidor, value))
  }

  function handleLimpiar() {
    setBuscar('')
    setEstado('todos')
    setCompetidor('todos')
    setOrdenar('nombre')
    router.replace('/dashboard/pacientes')
  }

  const hasFilters = !!(buscar || (estado && estado !== 'todos') || (competidor && competidor !== 'todos') || (ordenar && ordenar !== 'nombre'))

  const selectCls = 'text-sm text-gray-900 border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#27AE60]/30 focus:border-[#27AE60] bg-white'

  return (
    <div className="flex flex-wrap gap-3 mb-6">
      {/* Search */}
      <div className="relative flex-1 min-w-[180px] max-w-sm">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar por nombre..."
          className="w-full pl-9 pr-4 py-2.5 text-sm text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#27AE60]/30 focus:border-[#27AE60]"
        />
      </div>

      {/* Estado */}
      <select value={estado} onChange={(e) => handleEstado(e.target.value)} className={selectCls}>
        <option value="todos">Todos los estados</option>
        <option value="activo">Activos</option>
        <option value="inactivo">Inactivos</option>
      </select>

      {/* Competidor */}
      <select value={competidor} onChange={(e) => handleCompetidor(e.target.value)} className={selectCls}>
        <option value="todos">Todos</option>
        <option value="si">Competidores</option>
        <option value="no">No competidores</option>
      </select>

      {/* Ordenar */}
      <select value={ordenar} onChange={(e) => handleOrdenar(e.target.value)} className={selectCls}>
        <option value="nombre">Ordenar por nombre</option>
        <option value="pesaje">Por fecha de pesaje</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          onClick={handleLimpiar}
          className="text-sm text-gray-400 hover:text-gray-700 px-3 py-2.5 transition-colors self-center"
        >
          Limpiar
        </button>
      )}
    </div>
  )
}
