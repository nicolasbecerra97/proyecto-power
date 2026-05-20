'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function PacientesFiltros({
  initialBuscar = '',
  initialEstado = 'todos',
}: {
  initialBuscar?: string
  initialEstado?: string
}) {
  const router = useRouter()
  const [buscar, setBuscar] = useState(initialBuscar)
  const [estado, setEstado] = useState(initialEstado)
  const isFirstRender = useRef(true)

  function buildUrl(b: string, e: string) {
    const params = new URLSearchParams()
    if (b) params.set('buscar', b)
    if (e && e !== 'todos') params.set('estado', e)
    const qs = params.toString()
    return `/dashboard/pacientes${qs ? `?${qs}` : ''}`
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const timer = setTimeout(() => {
      router.replace(buildUrl(buscar, estado))
    }, 300)
    return () => clearTimeout(timer)
  }, [buscar]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleEstado(value: string) {
    setEstado(value)
    router.replace(buildUrl(buscar, value))
  }

  function handleLimpiar() {
    setBuscar('')
    setEstado('todos')
    router.replace('/dashboard/pacientes')
  }

  const hasFilters = !!(buscar || (estado && estado !== 'todos'))

  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-6">
      <div className="relative flex-1 max-w-sm">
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
          placeholder="Buscar por nombre..."
          className="w-full pl-9 pr-4 py-2.5 text-sm text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#27AE60]/30 focus:border-[#27AE60]"
        />
      </div>

      <select
        value={estado}
        onChange={(e) => handleEstado(e.target.value)}
        className="text-sm text-gray-900 border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#27AE60]/30 focus:border-[#27AE60] bg-white"
      >
        <option value="todos">Todos los estados</option>
        <option value="activo">Activos</option>
        <option value="inactivo">Inactivos</option>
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
