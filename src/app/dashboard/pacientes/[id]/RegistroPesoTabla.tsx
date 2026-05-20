'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { desactivarRegistroPeso } from '@/app/actions/pacientes'

type Registro = {
  id: string
  fecha: string
  peso_kg: number
  dia_semana: string | null
  notas: string | null
}

function formatFecha(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function diaSemanaAuto(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long' })
}

function DesactivarBtn({
  pacienteId,
  registroId,
  onDone,
}: {
  pacienteId: string
  registroId: string
  onDone: () => void
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmando, setConfirmando] = useState(false)

  if (!confirmando) {
    return (
      <button
        type="button"
        title="Desactivar registro"
        onClick={() => setConfirmando(true)}
        className="p-1.5 text-gray-300 hover:text-gray-500 hover:bg-gray-100 rounded-md transition-colors"
      >
        {/* archive-box icon */}
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
        </svg>
      </button>
    )
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setConfirmando(false)}
        className="text-xs text-gray-400 hover:text-gray-600 px-1.5 py-1 rounded transition-colors"
      >
        No
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            await desactivarRegistroPeso(pacienteId, registroId)
            onDone()
            router.refresh()
          })
        }}
        className="text-xs text-red-500 hover:text-red-700 font-medium px-1.5 py-1 rounded hover:bg-red-50 transition-colors disabled:opacity-50"
      >
        {isPending ? '...' : 'Sí'}
      </button>
    </div>
  )
}

export default function RegistroPesoTabla({
  initialRegistros,
  pacienteId,
}: {
  initialRegistros: Registro[]
  pacienteId: string
}) {
  const [registros, setRegistros] = useState(initialRegistros)

  // Sync when the server re-renders after revalidatePath (e.g. after update/deactivate)
  useEffect(() => {
    setRegistros(initialRegistros)
  }, [initialRegistros])

  function handleDesactivado(id: string) {
    setRegistros((prev) => prev.filter((r) => r.id !== id))
  }

  if (registros.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
          </svg>
        </div>
        <p className="text-sm text-gray-400">Sin registros de peso aún</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50/60 border-b border-gray-100">
            <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase tracking-wide">
              Fecha
            </th>
            <th className="text-left text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide hidden sm:table-cell">
              Día
            </th>
            <th className="text-right text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide">
              Peso (kg)
            </th>
            <th className="text-right text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide">
              Variación
            </th>
            <th className="text-left text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide hidden md:table-cell">
              Notas
            </th>
            <th className="w-10 px-2 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {registros.map((reg, idx) => {
            const pesoPrevio = registros[idx + 1]?.peso_kg ?? null
            const diff = pesoPrevio !== null ? +(reg.peso_kg - pesoPrevio).toFixed(2) : null
            const diaNombre = reg.dia_semana ?? diaSemanaAuto(reg.fecha)

            return (
              <tr key={reg.id} className="hover:bg-gray-50/50 transition-colors group">
                <td className="px-6 py-3.5 text-gray-900 font-medium whitespace-nowrap">
                  {formatFecha(reg.fecha)}
                </td>
                <td className="px-4 py-3.5 text-gray-500 capitalize whitespace-nowrap hidden sm:table-cell">
                  {diaNombre}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold text-gray-900 whitespace-nowrap">
                  {reg.peso_kg}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  {diff !== null ? (
                    <span
                      className={`inline-flex items-center gap-0.5 font-medium ${
                        diff < 0 ? 'text-[#27AE60]' : diff > 0 ? 'text-[#D94F3D]' : 'text-gray-400'
                      }`}
                    >
                      {diff < 0 ? (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                      ) : diff > 0 ? (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                        </svg>
                      ) : null}
                      {diff > 0 ? '+' : ''}{diff} kg
                    </span>
                  ) : (
                    <span className="text-gray-300">—</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-gray-400 text-xs hidden md:table-cell max-w-xs truncate">
                  {reg.notas ?? '—'}
                </td>
                <td className="px-2 py-3.5 text-right">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex justify-end">
                    <DesactivarBtn
                      pacienteId={pacienteId}
                      registroId={reg.id}
                      onDone={() => handleDesactivado(reg.id)}
                    />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
