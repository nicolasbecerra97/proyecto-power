'use client'

import { useState, useTransition, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts'
import { desactivarAntropometria, type RegistroAntropometria } from '@/app/actions/antropometria'
import AntropometriaEditModal from './AntropometriaEditModal'

// ── Config ────────────────────────────────────────────────────────────────────

const MASS_CONFIG = [
  { label: 'Adiposa',  color: '#F97316', pct: 'masa_adiposa_pct',  kg: 'masa_adiposa_kg',  invertGreen: false },
  { label: 'Muscular', color: '#3B82F6', pct: 'masa_muscular_pct', kg: 'masa_muscular_kg', invertGreen: true  },
  { label: 'Ósea',     color: '#27AE60', pct: 'masa_osea_pct',     kg: 'masa_osea_kg',     invertGreen: true  },
  { label: 'Residual', color: '#9CA3AF', pct: 'masa_residual_pct', kg: 'masa_residual_kg', invertGreen: false },
  { label: 'Piel',     color: '#C9A87C', pct: 'masa_piel_pct',     kg: 'masa_piel_kg',     invertGreen: false },
] as const

const PERIMETROS = [
  { label: 'Cintura',          key: 'perimetro_cintura_cm'          },
  { label: 'Cadera',           key: 'perimetro_cadera_cm'           },
  { label: 'Brazo relajado',   key: 'perimetro_brazo_relajado_cm'   },
  { label: 'Brazo contraído',  key: 'perimetro_brazo_contraido_cm'  },
  { label: 'Muslo',            key: 'perimetro_muslo_cm'            },
  { label: 'Pantorrilla',      key: 'perimetro_pantorrilla_cm'      },
] as const

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatFecha(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

// ── ArrowDiff ─────────────────────────────────────────────────────────────────

function ArrowDiff({
  curr, prev, invertGreen = false,
}: {
  curr: number | null
  prev: number | null
  invertGreen?: boolean
}) {
  if (curr === null || prev === null) return <span className="text-gray-300">—</span>
  const d = +(curr - prev).toFixed(2)
  if (d === 0) return <span className="text-xs text-gray-400">±0</span>
  const isPositive = d > 0
  const isGood = invertGreen ? isPositive : !isPositive
  const color = isGood ? '#27AE60' : '#D94F3D'
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-medium" style={{ color }}>
      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
          d={isPositive ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'} />
      </svg>
      {Math.abs(d)}
    </span>
  )
}

// ── SectionTitle ──────────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#D94F3D' }}>
      {children}
    </p>
  )
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function Modal({
  registro, prev, onClose, onEdit, pacienteId,
}: {
  registro: RegistroAntropometria
  prev: RegistroAntropometria | null
  onClose: () => void
  onEdit: () => void
  pacienteId: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmando, setConfirmando] = useState(false)

  function handleArchivar() {
    startTransition(async () => {
      await desactivarAntropometria(pacienteId, registro.id)
      onClose()
      router.refresh()
    })
  }

  const hasPliegues =
    registro.suma_6_pliegues_mm !== null || registro.indice_cintura_cadera !== null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] sm:max-h-[85vh] flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div
          className="px-6 py-5 flex items-start justify-between shrink-0"
          style={{ background: 'linear-gradient(135deg, #1A1A1A 0%, #2C2C2C 100%)' }}
        >
          <div>
            <div className="flex items-baseline gap-2 mb-1">
              <h2 className="text-xl font-semibold text-white">
                Medición #{registro.numero_medicion}
              </h2>
              {registro.numero_medicion === 0 && (
                <span className="text-sm" style={{ color: '#9CA3AF' }}>(inicial)</span>
              )}
            </div>
            <p className="text-sm" style={{ color: '#9CA3AF' }}>
              {formatFecha(registro.fecha)}
            </p>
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

        {/* ── Body ── */}
        <div className="overflow-y-auto flex-1 min-h-0 px-6 py-5 space-y-6">

          {/* Datos básicos */}
          <div>
            <SectionTitle>Datos básicos</SectionTitle>
            <div className="rounded-xl overflow-hidden border border-gray-100">
              {[
                { label: 'Peso',          curr: registro.peso_kg,          prev: prev?.peso_kg ?? null,          unit: 'kg' },
                { label: 'Talla',         curr: registro.talla_cm,         prev: prev?.talla_cm ?? null,         unit: 'cm' },
                { label: 'Talla sentado', curr: registro.talla_sentado_cm, prev: prev?.talla_sentado_cm ?? null, unit: 'cm' },
              ].map((r, i) => (
                <div
                  key={r.label}
                  className={`flex items-center justify-between px-4 py-2.5 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'}`}
                >
                  <span className="text-sm text-gray-500">{r.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">
                      {r.curr !== null ? `${r.curr} ${r.unit}` : '—'}
                    </span>
                    {r.prev !== null && r.curr !== null && (
                      <ArrowDiff curr={r.curr} prev={r.prev} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-100" />

          {/* Fraccionamiento 5 masas */}
          <div>
            <SectionTitle>Fraccionamiento 5 masas</SectionTitle>
            <div className="space-y-3">
              {MASS_CONFIG.map((m) => {
                const pctVal  = registro[m.pct as keyof RegistroAntropometria] as number | null
                const kgVal   = registro[m.kg  as keyof RegistroAntropometria] as number | null
                const prevPct = prev ? (prev[m.pct as keyof RegistroAntropometria] as number | null) : null

                return (
                  <div key={m.label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm text-gray-600">{m.label}</span>
                      <div className="flex items-center gap-3">
                        <span
                          className="text-sm font-semibold"
                          style={{ color: pctVal !== null ? m.color : '#D1D5DB' }}
                        >
                          {pctVal !== null ? `${pctVal}%` : '—'}
                        </span>
                        <span className="text-xs text-gray-400 w-14 text-right">
                          {kgVal !== null ? `${kgVal} kg` : '—'}
                        </span>
                        {prevPct !== null && pctVal !== null && (
                          <ArrowDiff curr={pctVal} prev={prevPct} invertGreen={m.invertGreen} />
                        )}
                      </div>
                    </div>
                    <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                      {pctVal !== null && (
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(pctVal, 100)}%`, backgroundColor: m.color }}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="border-t border-gray-100" />

          {/* Perímetros */}
          <div>
            <SectionTitle>Perímetros (cm)</SectionTitle>
            <div className="rounded-xl overflow-hidden border border-gray-100">
              {PERIMETROS.map((p, i) => {
                const val     = registro[p.key as keyof RegistroAntropometria] as number | null
                const prevVal = prev ? (prev[p.key as keyof RegistroAntropometria] as number | null) : null
                return (
                  <div
                    key={p.key}
                    className={`flex items-center justify-between px-4 py-2.5 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'}`}
                  >
                    <span className="text-sm text-gray-500">{p.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">
                        {val !== null ? `${val} cm` : '—'}
                      </span>
                      {prevVal !== null && val !== null && (
                        <ArrowDiff curr={val} prev={prevVal} />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="border-t border-gray-100" />

          {/* Pliegues */}
          <div>
            <SectionTitle>Pliegues</SectionTitle>
            {hasPliegues ? (
              <div className="rounded-xl overflow-hidden border border-gray-100">
                {registro.suma_6_pliegues_mm !== null && (
                  <div className="flex items-center justify-between px-4 py-2.5 bg-white">
                    <span className="text-sm text-gray-500">Suma 6 pliegues</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">
                        {registro.suma_6_pliegues_mm} mm
                      </span>
                      {prev?.suma_6_pliegues_mm != null && (
                        <ArrowDiff curr={registro.suma_6_pliegues_mm} prev={prev.suma_6_pliegues_mm} />
                      )}
                    </div>
                  </div>
                )}
                {registro.indice_cintura_cadera !== null && (
                  <div className={`flex items-center justify-between px-4 py-2.5 ${registro.suma_6_pliegues_mm !== null ? 'bg-gray-50/60' : 'bg-white'}`}>
                    <span className="text-sm text-gray-500">Índice cin./cad.</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">
                        {registro.indice_cintura_cadera}
                      </span>
                      {prev?.indice_cintura_cadera != null && (
                        <ArrowDiff curr={registro.indice_cintura_cadera} prev={prev.indice_cintura_cadera} />
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-gray-400 py-1">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <span className="text-sm">No registrado</span>
              </div>
            )}
          </div>

          {/* Notas */}
          {registro.notas && (
            <>
              <div className="border-t border-gray-100" />
              <div>
                <SectionTitle>Notas</SectionTitle>
                <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {registro.notas}
                </p>
              </div>
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-4 shrink-0">

          {/* Left: archive */}
          <div className="shrink-0 min-w-0">
            {!confirmando ? (
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className="flex items-center gap-1.5 text-xs transition-colors hover:opacity-70"
                style={{ color: '#888888' }}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
                    d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
                Archivar medición
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-gray-500 leading-snug max-w-[220px]">
                  ¿Archivar esta medición? Los datos se conservan pero no aparecerá en el historial activo.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmando(false)}
                    className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleArchivar}
                    className="text-xs text-white bg-[#D94F3D] hover:bg-[#C0392B] px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isPending ? '...' : 'Confirmar'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Edit + Close */}
          {!confirmando && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onEdit}
                className="flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg border transition-colors hover:bg-[#FEF2F0]"
                style={{ borderColor: '#D94F3D', color: '#D94F3D' }}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Editar
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium rounded-lg transition-colors text-white hover:opacity-90"
                style={{ backgroundColor: '#1A1A1A' }}
              >
                Cerrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Chart ─────────────────────────────────────────────────────────────────────

type ChartPoint = { label: string; Adiposa: number | null; Muscular: number | null }

function CustomTooltip({ active, payload, label }: {
  active?: boolean
  payload?: { name: string; value: number; color: string }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-md px-3 py-2 text-xs space-y-1">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: p.color }} />
          <span className="text-gray-500">{p.name}:</span>
          <span className="font-medium text-gray-900">{p.value !== null ? `${p.value}%` : '—'}</span>
        </div>
      ))}
    </div>
  )
}

function ComposicionChart({ registros }: { registros: RegistroAntropometria[] }) {
  const data: ChartPoint[] = useMemo(
    () =>
      [...registros]
        .sort((a, b) => a.numero_medicion - b.numero_medicion)
        .map((r) => ({
          label: r.numero_medicion === 0 ? 'Inicial' : `#${r.numero_medicion}`,
          Adiposa:  r.masa_adiposa_pct,
          Muscular: r.masa_muscular_pct,
        })),
    [registros]
  )

  const hasData = data.some((d) => d.Adiposa !== null || d.Muscular !== null)
  if (data.length < 2 || !hasData) return null

  return (
    <div className="px-6 py-5 border-t border-gray-50">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
        Evolución composición corporal
      </p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 4, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#9CA3AF' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#9CA3AF' }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} iconType="circle" iconSize={8} />
          <Line
            type="monotone"
            dataKey="Adiposa"
            stroke="#F97316"
            strokeWidth={2}
            dot={{ r: 3, fill: '#F97316', strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="Muscular"
            stroke="#3B82F6"
            strokeWidth={2}
            dot={{ r: 3, fill: '#3B82F6', strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function AntropometriaTabla({
  initialRegistros,
  pacienteId,
}: {
  initialRegistros: RegistroAntropometria[]
  pacienteId: string
}) {
  const [registros, setRegistros] = useState(initialRegistros)
  const [selected, setSelected] = useState<RegistroAntropometria | null>(null)
  const [editing, setEditing] = useState<RegistroAntropometria | null>(null)

  useEffect(() => {
    setRegistros(initialRegistros)
  }, [initialRegistros])

  const selectedPrev = selected
    ? (registros.find((r) => r.numero_medicion === selected.numero_medicion - 1) ?? null)
    : null

  if (registros.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <p className="text-sm text-gray-400">Sin mediciones aún</p>
      </div>
    )
  }

  return (
    <>
      {/* ── Table ── */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50/60 border-b border-gray-100">
              <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase tracking-wide">Fecha</th>
              <th className="text-left text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide">#</th>
              <th className="text-right text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide hidden sm:table-cell">Peso</th>
              <th className="text-right text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide">% Adiposa</th>
              <th className="text-right text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide">% Muscular</th>
              <th className="text-center text-xs font-medium text-gray-500 px-4 py-3 uppercase tracking-wide hidden md:table-cell">Variación</th>
              <th className="w-24 px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {registros.map((reg) => {
              const prevReg = registros.find((r) => r.numero_medicion === reg.numero_medicion - 1) ?? null
              return (
                <tr key={reg.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-3.5 text-gray-900 font-medium whitespace-nowrap">
                    {formatFecha(reg.fecha)}
                  </td>
                  <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap">
                    {reg.numero_medicion === 0 ? (
                      <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">inicial</span>
                    ) : (
                      `#${reg.numero_medicion}`
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap hidden sm:table-cell">
                    {reg.peso_kg !== null ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="font-semibold text-gray-900">{reg.peso_kg} kg</span>
                        {prevReg && <ArrowDiff curr={reg.peso_kg} prev={prevReg.peso_kg} />}
                      </div>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {reg.masa_adiposa_pct !== null ? (
                      <span className="font-medium" style={{ color: '#F97316' }}>
                        {reg.masa_adiposa_pct}%
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {reg.masa_muscular_pct !== null ? (
                      <span className="font-medium" style={{ color: '#3B82F6' }}>
                        {reg.masa_muscular_pct}%
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap hidden md:table-cell">
                    {prevReg ? (
                      <div className="inline-flex flex-col gap-0.5 text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-gray-400 w-7">Adi</span>
                          <ArrowDiff curr={reg.masa_adiposa_pct} prev={prevReg.masa_adiposa_pct} />
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-gray-400 w-7">Mus</span>
                          <ArrowDiff curr={reg.masa_muscular_pct} prev={prevReg.masa_muscular_pct} invertGreen />
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-300 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(reg)}
                      className="text-xs text-[#27AE60] hover:text-[#219A52] font-medium transition-colors"
                    >
                      Ver detalle
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* ── Chart ── */}
      <ComposicionChart registros={registros} />

      {/* ── Detail modal ── */}
      {selected && (
        <Modal
          registro={selected}
          prev={selectedPrev}
          pacienteId={pacienteId}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null) }}
        />
      )}

      {/* ── Edit modal ── */}
      {editing && (
        <AntropometriaEditModal
          key={editing.id}
          registro={editing}
          pacienteId={pacienteId}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
