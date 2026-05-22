'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { registrarAntropometria } from '@/app/actions/antropometria'

export default function AntropometriaForm({
  pacienteId,
  nextNumero,
}: {
  pacienteId: string
  nextNumero: number
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await registrarAntropometria(pacienteId, nextNumero, fd)
      if (result?.error) {
        setError(result.error)
      } else {
        formRef.current?.reset()
        setOpen(false)
        router.refresh()
      }
    })
  }

  const labelMedicion =
    nextNumero === 0 ? 'Medición inicial (#0)' : `Medición #${nextNumero}`

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hover:text-gray-700 transition-colors"
      >
        <svg
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-90' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
        </svg>
        Nueva medición — {labelMedicion}
      </button>

      {open && (
        <form ref={formRef} onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* ── Datos básicos ── */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Datos básicos
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs text-gray-500 mb-1">Fecha *</label>
                <input
                  type="date"
                  name="fecha"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Peso (kg)</label>
                <input
                  type="number"
                  name="peso_kg"
                  step="0.01"
                  min="0"
                  placeholder="70.5"
                  className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Talla (cm)</label>
                <input
                  type="number"
                  name="talla_cm"
                  step="0.1"
                  min="0"
                  placeholder="170.0"
                  className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Talla sentado (cm)</label>
                <input
                  type="number"
                  name="talla_sentado_cm"
                  step="0.1"
                  min="0"
                  placeholder="88.0"
                  className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
              </div>
            </div>
          </div>

          {/* ── Fraccionamiento 5 masas ── */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Fraccionamiento 5 masas
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left text-xs text-gray-400 font-medium pb-2 pr-4 w-32">Masa</th>
                    <th className="text-left text-xs text-gray-400 font-medium pb-2 px-2 w-28">%</th>
                    <th className="text-left text-xs text-gray-400 font-medium pb-2 px-2 w-28">kg</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Adiposa', pct: 'masa_adiposa_pct', kg: 'masa_adiposa_kg' },
                    { label: 'Muscular', pct: 'masa_muscular_pct', kg: 'masa_muscular_kg' },
                    { label: 'Ósea', pct: 'masa_osea_pct', kg: 'masa_osea_kg' },
                    { label: 'Residual', pct: 'masa_residual_pct', kg: 'masa_residual_kg' },
                    { label: 'Piel', pct: 'masa_piel_pct', kg: 'masa_piel_kg' },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="pr-4 py-1.5">
                        <span className="text-sm text-gray-700">{row.label}</span>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          name={row.pct}
                          step="0.01"
                          min="0"
                          max="100"
                          placeholder="0.00"
                          className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          name={row.kg}
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Perímetros ── */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Perímetros clave (cm)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Cintura', name: 'perimetro_cintura_cm' },
                { label: 'Cadera', name: 'perimetro_cadera_cm' },
                { label: 'Brazo relajado', name: 'perimetro_brazo_relajado_cm' },
                { label: 'Brazo contraído', name: 'perimetro_brazo_contraido_cm' },
                { label: 'Muslo', name: 'perimetro_muslo_cm' },
                { label: 'Pantorrilla', name: 'perimetro_pantorrilla_cm' },
              ].map((f) => (
                <div key={f.name}>
                  <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                  <input
                    type="number"
                    name={f.name}
                    step="0.1"
                    min="0"
                    placeholder="0.0"
                    className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* ── Otros ── */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Otros
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Suma 6 pliegues (mm)</label>
                <input
                  type="number"
                  name="suma_6_pliegues_mm"
                  step="0.1"
                  min="0"
                  placeholder="0.0"
                  className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Índice cintura/cadera</label>
                <input
                  type="number"
                  name="indice_cintura_cadera"
                  step="0.001"
                  min="0"
                  placeholder="0.000"
                  className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-xs text-gray-500 mb-1">Notas</label>
              <textarea
                name="notas"
                rows={2}
                placeholder="Observaciones..."
                className="w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] resize-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#D94F3D] bg-[#FDECEA] rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 bg-[#27AE60] hover:bg-[#219A52] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {isPending ? 'Guardando…' : 'Guardar medición'}
            </button>
            <button
              type="button"
              onClick={() => { setOpen(false); setError(null) }}
              className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
