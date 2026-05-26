'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { archivarCompetencia, restaurarCompetencia } from '@/app/actions/competencias'

type CompetenciaRow = {
  id: string
  torneo: string
  fecha_pesaje: string
  categoria_peso: number
  notas: string | null
}

function formatFecha(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function IconEyeSlash() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  )
}

export default function CompetenciasHistorial({
  historial,
  archivadas,
  pacienteId,
}: {
  historial: CompetenciaRow[]
  archivadas: CompetenciaRow[]
  pacienteId: string
}) {
  const router = useRouter()
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleArchivar(id: string) {
    startTransition(async () => {
      await archivarCompetencia(id, pacienteId)
      setConfirmingId(null)
      router.refresh()
    })
  }

  function handleRestaurar(id: string) {
    startTransition(async () => {
      await restaurarCompetencia(id, pacienteId)
      router.refresh()
    })
  }

  if (historial.length === 0 && archivadas.length === 0) return null

  return (
    <div className="px-6 py-5">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Competencias anteriores
      </p>

      {historial.length > 0 && (
        <div className="divide-y divide-gray-50">
          {historial.map((c) => (
            <div key={c.id} className="py-2.5 first:pt-0">
              {confirmingId === c.id ? (
                <div className="space-y-2">
                  <p className="text-xs text-gray-500">
                    ¿Ocultar esta competencia del historial? Los datos se conservan pero no aparecerá en el gráfico ni en el listado.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleArchivar(c.id)}
                      disabled={isPending}
                      className="text-xs font-semibold text-white bg-[#6B7280] hover:bg-[#4B5563] px-3 py-1 rounded-md transition-colors disabled:opacity-50"
                    >
                      Sí, ocultar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingId(null)}
                      disabled={isPending}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-700 truncate">{c.torneo}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {formatFecha(c.fecha_pesaje)} · Cat. {c.categoria_peso}kg
                      {c.notas ? ` · ${c.notas}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">
                      completada
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmingId(c.id)}
                      title="Ocultar del historial"
                      className="p-1 text-[#9CA3AF] hover:text-[#6B7280] transition-colors rounded"
                    >
                      <IconEyeSlash />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {archivadas.length > 0 && (
        <div className={`${historial.length > 0 ? 'mt-3 pt-3 border-t border-gray-50' : ''}`}>
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg
              className={`w-3 h-3 transition-transform ${showArchived ? 'rotate-90' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            {showArchived ? 'Ocultar archivadas' : `Mostrar archivadas (${archivadas.length})`}
          </button>

          {showArchived && (
            <div className="mt-2 divide-y divide-gray-50">
              {archivadas.map((c) => (
                <div key={c.id} className="py-2.5 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-300 truncate">{c.torneo}</p>
                      <p className="text-xs text-gray-300 mt-0.5">
                        {formatFecha(c.fecha_pesaje)} · Cat. {c.categoria_peso}kg
                        {c.notas ? ` · ${c.notas}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-50 text-gray-300">
                        archivada
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRestaurar(c.id)}
                        disabled={isPending}
                        title="Restaurar"
                        className="text-xs font-medium text-[#9CA3AF] hover:text-[#6B7280] transition-colors disabled:opacity-50"
                      >
                        Restaurar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
