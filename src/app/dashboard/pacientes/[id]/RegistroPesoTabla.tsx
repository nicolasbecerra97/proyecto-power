'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { desactivarRegistroPeso } from '@/app/actions/pacientes'

const PAGE_SIZE = 5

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

function Pagination({
  page,
  totalPages,
  total,
  onPage,
}: {
  page: number
  totalPages: number
  total: number
  onPage: (p: number) => void
}) {
  if (totalPages <= 1) return null

  const startItem = page * PAGE_SIZE + 1
  const endItem = Math.min((page + 1) * PAGE_SIZE, total)

  // Sliding window of up to 5 page buttons
  let windowStart = Math.max(0, page - 2)
  const windowEnd = Math.min(totalPages - 1, windowStart + 4)
  windowStart = Math.max(0, windowEnd - 4)
  const pageButtons = Array.from({ length: windowEnd - windowStart + 1 }, (_, i) => windowStart + i)

  const btnBase =
    'min-w-[32px] h-8 px-2 text-sm rounded-md border transition-colors flex items-center justify-center'
  const btnActive = 'bg-[#27AE60] border-[#27AE60] text-white font-medium'
  const btnInactive = 'border-gray-200 text-gray-600 hover:bg-gray-50'
  const btnDisabled = 'border-gray-100 text-gray-300 cursor-not-allowed'

  return (
    <div className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-gray-50">
      <p className="text-xs text-gray-400 order-2 sm:order-1">
        Mostrando {startItem}–{endItem} de {total} registro{total !== 1 ? 's' : ''}
      </p>

      <div className="flex items-center gap-1 order-1 sm:order-2">
        {/* Anterior */}
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page === 0}
          className={`${btnBase} ${page === 0 ? btnDisabled : btnInactive} gap-1`}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="hidden sm:inline">Anterior</span>
        </button>

        {/* Número de páginas */}
        {pageButtons.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPage(p)}
            className={`${btnBase} ${p === page ? btnActive : btnInactive}`}
          >
            {p + 1}
          </button>
        ))}

        {/* Siguiente */}
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page === totalPages - 1}
          className={`${btnBase} ${page === totalPages - 1 ? btnDisabled : btnInactive} gap-1`}
        >
          <span className="hidden sm:inline">Siguiente</span>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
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
  const [page, setPage] = useState(0)

  useEffect(() => {
    setRegistros(initialRegistros)
    setPage(0)
  }, [initialRegistros])

  function handleDesactivado(id: string) {
    setRegistros((prev) => {
      const next = prev.filter((r) => r.id !== id)
      const newTotalPages = Math.ceil(next.length / PAGE_SIZE)
      setPage((p) => (p >= newTotalPages && p > 0 ? newTotalPages - 1 : p))
      return next
    })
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

  const totalPages = Math.ceil(registros.length / PAGE_SIZE)
  const startIdx = page * PAGE_SIZE
  const pageRegistros = registros.slice(startIdx, startIdx + PAGE_SIZE)

  return (
    <div>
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
            {pageRegistros.map((reg, idx) => {
              // diff against the record immediately older in the full sorted array
              const fullIdx = startIdx + idx
              const pesoPrevio = registros[fullIdx + 1]?.peso_kg ?? null
              const diff = pesoPrevio !== null ? +(reg.peso_kg - pesoPrevio).toFixed(3) : null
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
                    {parseFloat(String(reg.peso_kg))}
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

      <Pagination
        page={page}
        totalPages={totalPages}
        total={registros.length}
        onPage={setPage}
      />
    </div>
  )
}
