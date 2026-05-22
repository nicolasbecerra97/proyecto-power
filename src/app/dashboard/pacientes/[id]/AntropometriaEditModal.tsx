'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { editarAntropometria, type RegistroAntropometria } from '@/app/actions/antropometria'

function formatFecha(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#D94F3D' }}>
      {children}
    </p>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  )
}

const INPUT = 'w-full text-sm border-[1.5px] border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]'

export default function AntropometriaEditModal({
  registro,
  pacienteId,
  onClose,
}: {
  registro: RegistroAntropometria
  pacienteId: string
  onClose: () => void
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await editarAntropometria(pacienteId, registro.id, fd)
      if (result?.error) {
        setError(result.error)
      } else {
        onClose()
        router.refresh()
      }
    })
  }

  const n = (v: number | null) => (v !== null ? String(v) : '')

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[95vh] sm:max-h-[85vh] flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div
          className="px-6 py-5 flex items-start justify-between shrink-0"
          style={{ background: 'linear-gradient(135deg, #1A1A1A 0%, #2C2C2C 100%)' }}
        >
          <div>
            <div className="flex items-baseline gap-2 mb-1">
              <h2 className="text-xl font-semibold text-white">
                Editar Medición #{registro.numero_medicion}
              </h2>
              {registro.numero_medicion === 0 && (
                <span className="text-sm" style={{ color: '#9CA3AF' }}>(inicial)</span>
              )}
            </div>
            <p className="text-sm" style={{ color: '#9CA3AF' }}>{formatFecha(registro.fecha)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors mt-0.5 text-gray-400 hover:text-white"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── Form body ── */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto flex-1 min-h-0 px-6 py-5 space-y-6">

            {/* Datos básicos */}
            <div>
              <SectionTitle>Datos básicos</SectionTitle>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <Field label="Fecha *">
                    <input type="date" name="fecha" required defaultValue={registro.fecha} className={INPUT} />
                  </Field>
                </div>
                <Field label="Peso (kg)">
                  <input type="number" name="peso_kg" step="0.01" min="0" defaultValue={n(registro.peso_kg)} placeholder="70.5" className={INPUT} />
                </Field>
                <Field label="Talla (cm)">
                  <input type="number" name="talla_cm" step="0.1" min="0" defaultValue={n(registro.talla_cm)} placeholder="170.0" className={INPUT} />
                </Field>
                <Field label="Talla sentado (cm)">
                  <input type="number" name="talla_sentado_cm" step="0.1" min="0" defaultValue={n(registro.talla_sentado_cm)} placeholder="88.0" className={INPUT} />
                </Field>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            {/* Fraccionamiento 5 masas */}
            <div>
              <SectionTitle>Fraccionamiento 5 masas</SectionTitle>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="text-left text-xs text-gray-400 font-medium pb-2 pr-4 w-28">Masa</th>
                      <th className="text-left text-xs text-gray-400 font-medium pb-2 px-2 w-28">%</th>
                      <th className="text-left text-xs text-gray-400 font-medium pb-2 px-2 w-28">kg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Adiposa',  pct: 'masa_adiposa_pct',  kg: 'masa_adiposa_kg',  vPct: registro.masa_adiposa_pct,  vKg: registro.masa_adiposa_kg  },
                      { label: 'Muscular', pct: 'masa_muscular_pct', kg: 'masa_muscular_kg', vPct: registro.masa_muscular_pct, vKg: registro.masa_muscular_kg },
                      { label: 'Ósea',     pct: 'masa_osea_pct',     kg: 'masa_osea_kg',     vPct: registro.masa_osea_pct,     vKg: registro.masa_osea_kg     },
                      { label: 'Residual', pct: 'masa_residual_pct', kg: 'masa_residual_kg', vPct: registro.masa_residual_pct, vKg: registro.masa_residual_kg },
                      { label: 'Piel',     pct: 'masa_piel_pct',     kg: 'masa_piel_kg',     vPct: registro.masa_piel_pct,     vKg: registro.masa_piel_kg     },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td className="pr-4 py-1.5 text-sm text-gray-700">{row.label}</td>
                        <td className="px-2 py-1.5">
                          <input type="number" name={row.pct} step="0.01" min="0" max="100"
                            defaultValue={n(row.vPct)} placeholder="0.00" className={INPUT} />
                        </td>
                        <td className="px-2 py-1.5">
                          <input type="number" name={row.kg} step="0.01" min="0"
                            defaultValue={n(row.vKg)} placeholder="0.00" className={INPUT} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            {/* Perímetros */}
            <div>
              <SectionTitle>Perímetros clave (cm)</SectionTitle>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Cintura',          name: 'perimetro_cintura_cm',          v: registro.perimetro_cintura_cm          },
                  { label: 'Cadera',           name: 'perimetro_cadera_cm',           v: registro.perimetro_cadera_cm           },
                  { label: 'Brazo relajado',   name: 'perimetro_brazo_relajado_cm',   v: registro.perimetro_brazo_relajado_cm   },
                  { label: 'Brazo contraído',  name: 'perimetro_brazo_contraido_cm',  v: registro.perimetro_brazo_contraido_cm  },
                  { label: 'Muslo',            name: 'perimetro_muslo_cm',            v: registro.perimetro_muslo_cm            },
                  { label: 'Pantorrilla',      name: 'perimetro_pantorrilla_cm',      v: registro.perimetro_pantorrilla_cm      },
                ].map((f) => (
                  <Field key={f.name} label={f.label}>
                    <input type="number" name={f.name} step="0.1" min="0"
                      defaultValue={n(f.v)} placeholder="0.0" className={INPUT} />
                  </Field>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-100" />

            {/* Otros */}
            <div>
              <SectionTitle>Otros</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Suma 6 pliegues (mm)">
                  <input type="number" name="suma_6_pliegues_mm" step="0.1" min="0"
                    defaultValue={n(registro.suma_6_pliegues_mm)} placeholder="0.0" className={INPUT} />
                </Field>
                <Field label="Índice cintura/cadera">
                  <input type="number" name="indice_cintura_cadera" step="0.001" min="0"
                    defaultValue={n(registro.indice_cintura_cadera)} placeholder="0.000" className={INPUT} />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Notas">
                  <textarea name="notas" rows={2} placeholder="Observaciones..."
                    defaultValue={registro.notas ?? ''}
                    className={`${INPUT} resize-none`} />
                </Field>
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#D94F3D] bg-[#FDECEA] rounded-lg px-3 py-2">{error}</p>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-sm font-medium rounded-lg text-white transition-colors hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: '#1A1A1A' }}
            >
              {isPending ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
