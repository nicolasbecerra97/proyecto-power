'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { editarPaciente, toggleEstadoPaciente } from '@/app/actions/pacientes'
import BadgeEstado from '@/components/BadgeEstado'
import { SEMAFORO_STYLES, calcBadgeLabel } from '@/lib/semaforo'
import type { SemaforoColor } from '@/lib/semaforo'

// ─── Types ────────────────────────────────────────────────────────────────────

export type PacienteRow = {
  id: string
  nombre: string
  email: string | null
  telefono: string | null
  fecha_nacimiento: string | null
  talla_cm: number | null
  objetivo: string | null
  objetivo_especifico: string | null
  dias_entrenamiento: number | null
  horario_entrenamiento: string | null
  notas: string | null
  estado: string
  creado_en: string
  es_competidor: boolean
  // Enriched server-side (optional)
  _semaforo?: SemaforoColor | null
  _pct?: number | null
  _kg?: number | null
  _torneo?: string | null
  _fecha_pesaje?: string | null
  _pesoActual?: number | null
  _categoria_peso?: number | null
}

// ─── Constants ────────────────────────────────────────────────────────────────

const OBJETIVOS = [
  'Definición',
  'Volumen',
  'Pérdida de peso',
  'Salud general',
  'Rendimiento deportivo',
]


// ─── EditModal ────────────────────────────────────────────────────────────────

function EditModal({
  paciente,
  onClose,
  onSuccess,
}: {
  paciente: PacienteRow
  onClose: () => void
  onSuccess: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await editarPaciente(paciente.id, formData)
      if (result?.error) {
        setError(result.error)
      } else {
        onSuccess()
      }
    })
  }

  const inputCls =
    'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />

      <div className="relative bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-[#F8F9FA] rounded-t-2xl">
          <div>
            <h2 className="text-[15px] font-semibold text-gray-900">Editar paciente</h2>
            <p className="text-xs text-gray-500 mt-0.5">{paciente.nombre}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Información personal */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Información personal
            </h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Nombre completo <span className="text-red-500">*</span>
              </label>
              <input name="nombre" type="text" required defaultValue={paciente.nombre} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input name="email" type="email" defaultValue={paciente.email ?? ''} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Teléfono</label>
                <input name="telefono" type="tel" defaultValue={paciente.telefono ?? ''} className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Fecha de nacimiento
                </label>
                <input
                  name="fecha_nacimiento"
                  type="date"
                  defaultValue={paciente.fecha_nacimiento ?? ''}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Talla <span className="text-gray-400 font-normal">(cm)</span>
                </label>
                <input
                  name="talla_cm"
                  type="number"
                  min="100"
                  max="250"
                  defaultValue={paciente.talla_cm ?? ''}
                  placeholder="170"
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Entrenamiento y objetivo */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Entrenamiento y objetivo
            </h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Objetivo principal
              </label>
              <select name="objetivo" defaultValue={paciente.objetivo ?? ''} className={inputCls}>
                <option value="">Sin objetivo definido</option>
                {OBJETIVOS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Objetivo específico{' '}
                <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <input
                name="objetivo_especifico"
                type="text"
                defaultValue={paciente.objetivo_especifico ?? ''}
                placeholder="ej: Nacional 2026 WRPF, Maratón de Buenos Aires..."
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Días por semana
                </label>
                <input
                  name="dias_entrenamiento"
                  type="number"
                  min="0"
                  max="7"
                  defaultValue={paciente.dias_entrenamiento ?? ''}
                  placeholder="4"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Horario</label>
                <input
                  name="horario_entrenamiento"
                  type="text"
                  defaultValue={paciente.horario_entrenamiento ?? ''}
                  placeholder="Mañana / Tarde"
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Competidor */}
          <div className="flex items-center justify-between py-2 border-t border-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-700">Es competidor</p>
              <p className="text-xs text-gray-400 mt-0.5">Habilita el seguimiento de competencias y pesajes</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                name="es_competidor"
                defaultChecked={paciente.es_competidor ?? false}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:bg-[#27AE60] peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
            </label>
          </div>

          {/* Notas */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Notas</label>
            <textarea
              name="notas"
              rows={3}
              defaultValue={paciente.notas ?? ''}
              placeholder="Restricciones, alergias, observaciones..."
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="bg-primary hover:bg-primary-dark disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-btn-coral"
            >
              {isPending ? 'Guardando...' : 'Guardar cambios'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 transition-colors px-3 py-2.5"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── PacientesTable ───────────────────────────────────────────────────────────

export default function PacientesTable({
  initialPacientes,
}: {
  initialPacientes: PacienteRow[]
}) {
  const router = useRouter()
  const [pacientes, setPacientes] = useState(initialPacientes)
  const [editingPaciente, setEditingPaciente] = useState<PacienteRow | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    setPacientes(initialPacientes)
  }, [initialPacientes])

  async function handleToggleEstado(p: PacienteRow) {
    if (togglingIds.has(p.id)) return
    const nuevoEstado = p.estado === 'activo' ? 'inactivo' : 'activo'

    setPacientes((prev) => prev.map((x) => (x.id === p.id ? { ...x, estado: nuevoEstado } : x)))
    setTogglingIds((prev) => new Set(prev).add(p.id))
    setConfirmingId(null)

    const result = await toggleEstadoPaciente(p.id, nuevoEstado)

    setTogglingIds((prev) => {
      const next = new Set(prev)
      next.delete(p.id)
      return next
    })

    if (result.error) {
      setPacientes((prev) => prev.map((x) => (x.id === p.id ? { ...x, estado: p.estado } : x)))
    }
  }

  function handleEditSuccess() {
    setEditingPaciente(null)
    router.refresh()
  }

  const thCls = 'text-left text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3'

  return (
    <>
      {editingPaciente && (
        <EditModal
          paciente={editingPaciente}
          onClose={() => setEditingPaciente(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-260px)]">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-gray-100 border-b border-gray-200">
                <th className={`${thCls} pl-6`}>Paciente</th>
                <th className={`${thCls} w-44 hidden md:table-cell`}>Contacto</th>
                <th className={`${thCls} w-40 hidden lg:table-cell`}>Objetivo</th>
                <th className={`${thCls} w-28`}>Estado</th>
                <th className="w-40 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {pacientes.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => {
                    if (confirmingId === p.id) return
                    router.push(`/dashboard/pacientes/${p.id}`)
                  }}
                >
                  {/* Paciente */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          p.estado === 'activo' ? 'bg-primary-soft' : 'bg-gray-100'
                        }`}
                      >
                        <span
                          className={`font-semibold text-sm ${
                            p.estado === 'activo' ? 'text-primary' : 'text-gray-400'
                          }`}
                        >
                          {p.nombre.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p
                            className={`font-medium truncate ${
                              p.estado === 'activo' ? 'text-gray-900' : 'text-gray-400'
                            }`}
                          >
                            {p.nombre}
                          </p>
                          {p.es_competidor && (
                            <svg className="w-3.5 h-3.5 text-amber-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 21h8l-1-4H9l-1 4zm4-18C9.239 3 7 5.239 7 8c0 2.076 1.191 3.875 2.934 4.772L10.5 15h3l.566-2.228C15.809 11.875 17 10.076 17 8c0-2.761-2.239-5-5-5z" />
                            </svg>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p className="text-xs text-gray-400 truncate md:hidden">
                            {[p.email, p.telefono].filter(Boolean).join(' · ') || 'Sin contacto'}
                          </p>
                          {p._semaforo && p._pesoActual != null && p._categoria_peso != null && (
                            <span
                              className="text-xs font-medium px-1.5 py-0.5 rounded-full shrink-0"
                              style={{ backgroundColor: SEMAFORO_STYLES[p._semaforo].bg, color: SEMAFORO_STYLES[p._semaforo].text }}
                            >
                              {calcBadgeLabel(p._pesoActual, p._categoria_peso)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Contacto */}
                  <td className="px-4 py-4 w-44 hidden md:table-cell">
                    <p className="text-xs text-gray-600 truncate">
                      {p.email ?? <span className="text-gray-300">—</span>}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{p.telefono ?? ''}</p>
                  </td>

                  {/* Objetivo */}
                  <td className="px-4 py-4 w-40 hidden lg:table-cell">
                    <p className="text-xs text-gray-600 truncate">{p.objetivo ?? <span className="text-gray-300">—</span>}</p>
                  </td>

                  {/* Estado */}
                  <td className="px-4 py-4 w-28">
                    <BadgeEstado estado={p.estado} />
                  </td>

                  {/* Acciones */}
                  <td
                    className="px-4 py-4 w-40"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {confirmingId === p.id ? (
                      <div className="flex flex-col gap-1.5">
                        <p className="text-xs text-gray-600 leading-tight">
                          ¿Dar de baja a{' '}
                          <span className="font-medium">{p.nombre.split(' ')[0]}</span>?
                        </p>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={togglingIds.has(p.id)}
                            onClick={() => handleToggleEstado(p)}
                            className="text-xs font-medium px-2.5 py-1 rounded-md border border-[#FDECEA] bg-[#FDECEA] text-[#D94F3D] hover:bg-red-100 transition-colors disabled:opacity-50"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            className="text-xs font-medium px-2.5 py-1 rounded-md border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition-colors"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingPaciente(p)}
                          className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Editar
                        </button>
                        {p.estado === 'activo' ? (
                          <button
                            type="button"
                            onClick={() => setConfirmingId(p.id)}
                            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-[#FDECEA] text-[#D94F3D] hover:bg-[#FDECEA] transition-colors"
                          >
                            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7a4 4 0 11-8 0 4 4 0 018 0zM9 14a6 6 0 00-6 6v1h12v-1a6 6 0 00-6-6zM21 12h-6" />
                            </svg>
                            Dar de baja
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={togglingIds.has(p.id)}
                            onClick={() => handleToggleEstado(p)}
                            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-[#E8F5E9] text-[#2E7D32] hover:bg-[#E8F5E9] transition-colors disabled:opacity-50"
                          >
                            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                            </svg>
                            Reactivar
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
