'use client'

import { useState, useMemo, useRef, useCallback } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Dot,
  ReferenceLine,
} from 'recharts'

type Registro = { fecha: string; peso_kg: number }

type CompetenciaParaGrafico = {
  id: string
  torneo: string
  fecha_pesaje: string
  categoria_peso: number
  estado: string
}

type Punto = {
  fechaISO: string
  fechaCorta: string
  fechaCompleta: string
  peso: number | null
  diff: number | null
  color: string
  ghost: boolean
}

type Period = 'todo' | '6m' | '3m' | '1m'

type HoveredComp = {
  comp: CompetenciaParaGrafico
  x: number
  y: number
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'todo', label: 'Todo' },
  { key: '6m', label: '6 meses' },
  { key: '3m', label: '3 meses' },
  { key: '1m', label: '1 mes' },
]

function formatFechaCorta(iso: string): string {
  const [, mes, dia] = iso.split('-')
  return `${dia}/${mes}`
}

function formatFechaCompleta(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function subMonths(date: Date, months: number): Date {
  const d = new Date(date)
  d.setMonth(d.getMonth() - months)
  return d
}

// ─── Weight data tooltip ──────────────────────────────────────────────────────

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: Punto }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  if (p.peso === null) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md px-3 py-2.5 text-xs min-w-[130px]">
      <p className="text-gray-500 mb-1.5">{p.fechaCompleta}</p>
      <p className="text-gray-900 font-semibold text-sm">{p.peso} kg</p>
      {p.diff !== null ? (
        <p className={`mt-1 font-medium ${p.diff < 0 ? 'text-[#27AE60]' : p.diff > 0 ? 'text-[#E53935]' : 'text-gray-400'}`}>
          {p.diff > 0 ? '+' : ''}{p.diff} kg
        </p>
      ) : (
        <p className="mt-1 text-gray-400">Primer registro</p>
      )}
    </div>
  )
}

// ─── Competition hover tooltip ────────────────────────────────────────────────

function CompTooltip({ data }: { data: HoveredComp }) {
  const { comp, x, y } = data
  const isActiva = comp.estado === 'activa'
  return (
    <div
      className="absolute pointer-events-none z-20 bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2.5 min-w-[175px]"
      style={{
        left: x,
        top: y,
        transform: 'translate(-50%, calc(-100% - 10px))',
      }}
    >
      <p className="font-semibold text-gray-900 text-[13px] mb-1.5 leading-snug">{comp.torneo}</p>
      <div className="space-y-0.5 text-xs text-gray-500">
        <p>Pesaje: {formatFechaCompleta(comp.fecha_pesaje)}</p>
        <p>Categoría: -{comp.categoria_peso} kg</p>
      </div>
      <p className={`mt-1.5 text-xs font-medium ${isActiva ? 'text-[#F57F17]' : 'text-[#6B7280]'}`}>
        {isActiva ? '● Próximo pesaje' : '✓ Completada'}
      </p>
    </div>
  )
}

// ─── Legend ───────────────────────────────────────────────────────────────────

function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <svg width="20" height="10" className="shrink-0">
        <line
          x1="0" y1="5" x2="20" y2="5"
          stroke={color}
          strokeWidth={dashed ? 1.5 : 2}
          strokeDasharray={dashed ? '4 2' : undefined}
        />
      </svg>
      <span className="text-[11px] text-gray-400">{label}</span>
    </div>
  )
}

// ─── Reference line label types ───────────────────────────────────────────────

type LabelViewBox = { x?: number; y?: number; width?: number; height?: number }
type LabelProps = { viewBox?: LabelViewBox }

// ─── Main component ───────────────────────────────────────────────────────────

export default function PesoChart({
  registros,
  competencias = [],
}: {
  registros: Registro[]
  competencias?: CompetenciaParaGrafico[]
}) {
  const [period, setPeriod] = useState<Period>('todo')
  const [hoveredComp, setHoveredComp] = useState<HoveredComp | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleLineHover = useCallback((comp: CompetenciaParaGrafico, e: React.MouseEvent) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    setHoveredComp({ comp, x: e.clientX - rect.left, y: e.clientY - rect.top })
  }, [])

  const clearHover = useCallback(() => setHoveredComp(null), [])

  const allOrdered = useMemo(() => [...registros].reverse(), [registros])

  const filtered = useMemo(() => {
    if (period === 'todo') return allOrdered
    const months = period === '6m' ? 6 : period === '3m' ? 3 : 1
    const cutoff = subMonths(new Date(), months).toISOString().slice(0, 10)
    return allOrdered.filter((r) => r.fecha >= cutoff)
  }, [allOrdered, period])

  const realPuntos: Punto[] = useMemo(() =>
    filtered.map((r, i) => {
      const prev = filtered[i - 1]
      const diff = prev ? +(r.peso_kg - prev.peso_kg).toFixed(3) : null
      let color = '#9E9E9E'
      if (prev) color = r.peso_kg <= prev.peso_kg ? '#27AE60' : '#E53935'
      return {
        fechaISO: r.fecha,
        fechaCorta: formatFechaCorta(r.fecha),
        fechaCompleta: formatFechaCompleta(r.fecha),
        peso: r.peso_kg,
        diff,
        color,
        ghost: false,
      }
    }),
  [filtered])

  const puntos: Punto[] = useMemo(() => {
    const existingISOs = new Set(realPuntos.map((p) => p.fechaISO))
    const cutoff =
      period === 'todo'
        ? null
        : subMonths(new Date(), period === '6m' ? 6 : period === '3m' ? 3 : 1)
            .toISOString()
            .slice(0, 10)

    const ghosts: Punto[] = competencias
      .filter((c) => {
        if (existingISOs.has(c.fecha_pesaje)) return false
        if (c.estado === 'activa') return true
        return cutoff ? c.fecha_pesaje >= cutoff : true
      })
      .map((c) => ({
        fechaISO: c.fecha_pesaje,
        fechaCorta: formatFechaCorta(c.fecha_pesaje),
        fechaCompleta: formatFechaCompleta(c.fecha_pesaje),
        peso: null,
        diff: null,
        color: 'transparent',
        ghost: true,
      }))

    return [...realPuntos, ...ghosts].sort((a, b) => a.fechaISO.localeCompare(b.fechaISO))
  }, [realPuntos, competencias, period])

  if (realPuntos.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-gray-400">
        Sin datos en este período
      </div>
    )
  }

  const weights = realPuntos.map((p) => p.peso as number)
  const categoryWeights = competencias.map((c) => c.categoria_peso)
  const allWeights = [...weights, ...categoryWeights]
  const minW = Math.min(...allWeights)
  const maxW = Math.max(...allWeights)
  const padding = Math.max((maxW - minW) * 0.3, 1)
  const domainMin = Math.floor(minW - padding)
  const domainMax = Math.ceil(maxW + padding)

  const activa = competencias.find((c) => c.estado === 'activa') ?? null
  const completadas = competencias.filter((c) => c.estado === 'completada')
  const hasLines = activa !== null || completadas.length > 0

  return (
    <div className="space-y-3">
      {/* Period selector */}
      <div className="flex items-center gap-1">
        {PERIODS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setPeriod(key)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              period === key
                ? 'bg-[#27AE60] text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Chart container — position:relative so the tooltip can be positioned inside */}
      <div ref={containerRef} className="relative">
        <ResponsiveContainer width="100%" height={220}>
          <LineChart
            data={puntos}
            margin={{ top: hasLines ? 38 : 8, right: 16, left: -8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
            <XAxis
              dataKey="fechaISO"
              tickFormatter={formatFechaCorta}
              tick={{ fontSize: 11, fill: '#9E9E9E' }}
              tickLine={false}
              axisLine={{ stroke: '#DEE2E6' }}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[domainMin, domainMax]}
              tick={{ fontSize: 11, fill: '#9E9E9E' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}`}
              width={36}
            />
            <Tooltip content={<CustomTooltip />} />

            {/* Weight line */}
            <Line
              type="monotone"
              dataKey="peso"
              stroke="#27AE60"
              strokeWidth={2}
              connectNulls={true}
              dot={(props) => {
                const { cx, cy, index } = props
                const punto = puntos[index]
                if (!punto || punto.peso === null || typeof cy !== 'number' || isNaN(cy)) {
                  return <g key={`dot-${index}`} />
                }
                return (
                  <Dot
                    key={`dot-${index}`}
                    cx={cx}
                    cy={cy}
                    r={4}
                    fill={punto.color}
                    stroke="#fff"
                    strokeWidth={1.5}
                  />
                )
              }}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2, fill: '#27AE60' }}
            />

            {/* Completed — soft horizontal category lines */}
            {completadas.map((c) => (
              <ReferenceLine
                key={`cat-comp-${c.id}`}
                y={c.categoria_peso}
                stroke="#E0E0E0"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
            ))}

            {/* Completed — visible vertical lines with interactive label */}
            {completadas.map((c) => (
              <ReferenceLine
                key={`vert-comp-${c.id}`}
                x={c.fecha_pesaje}
                stroke="#6B7280"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                label={(props: LabelProps) => {
                  const lx = props.viewBox?.x ?? 0
                  const top = props.viewBox?.y ?? 0
                  const h = props.viewBox?.height ?? 200
                  const rectY = top - 24
                  const lbl = formatFechaCorta(c.fecha_pesaje)
                  const W = lbl.length * 6.2 + 12
                  return (
                    <g
                      onMouseEnter={(e: React.MouseEvent<SVGGElement>) => handleLineHover(c, e)}
                      onMouseMove={(e: React.MouseEvent<SVGGElement>) => handleLineHover(c, e)}
                      onMouseLeave={clearHover}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Wide transparent hover target over the full line */}
                      <rect x={lx - 8} y={top} width={16} height={h} fill="transparent" />
                      {/* Date label box */}
                      <rect x={lx - W / 2} y={rectY} width={W} height={18} rx={4} fill="#6B7280" />
                      <text x={lx} y={rectY + 13} textAnchor="middle" fill="white" fontSize={10} fontWeight="600">
                        {lbl}
                      </text>
                      {/* Dot marker at top of line */}
                      <circle cx={lx} cy={top + 5} r={3.5} fill="#6B7280" />
                    </g>
                  )
                }}
              />
            ))}

            {/* Active — red dashed horizontal category line */}
            {activa && (
              <ReferenceLine
                y={activa.categoria_peso}
                stroke="#D94F3D"
                strokeDasharray="5 3"
                strokeWidth={1.5}
                label={(props: LabelProps) => {
                  const lx = (props.viewBox?.x ?? 0) + 4
                  const ly = (props.viewBox?.y ?? 0) - 4
                  return (
                    <text x={lx} y={ly} fill="#D94F3D" fontSize={10} fontWeight={500}>
                      {`Cat: ${activa.categoria_peso}kg`}
                    </text>
                  )
                }}
              />
            )}

            {/* Active — orange solid vertical line with interactive label */}
            {activa && (
              <ReferenceLine
                x={activa.fecha_pesaje}
                stroke="#F57F17"
                strokeWidth={2}
                label={(props: LabelProps) => {
                  const lx = props.viewBox?.x ?? 0
                  const top = props.viewBox?.y ?? 0
                  const h = props.viewBox?.height ?? 200
                  const rectY = top - 24
                  const lbl = formatFechaCompleta(activa.fecha_pesaje)
                  const W = lbl.length * 5.8 + 14
                  return (
                    <g
                      onMouseEnter={(e: React.MouseEvent<SVGGElement>) => handleLineHover(activa, e)}
                      onMouseMove={(e: React.MouseEvent<SVGGElement>) => handleLineHover(activa, e)}
                      onMouseLeave={clearHover}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Wide transparent hover target */}
                      <rect x={lx - 10} y={top} width={20} height={h} fill="transparent" />
                      {/* Date label box */}
                      <rect x={lx - W / 2} y={rectY} width={W} height={18} rx={4} fill="#F57F17" />
                      <text x={lx} y={rectY + 13} textAnchor="middle" fill="white" fontSize={10} fontWeight="600">
                        {lbl}
                      </text>
                    </g>
                  )
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>

        {/* Floating competition tooltip */}
        {hoveredComp && <CompTooltip data={hoveredComp} />}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
        <LegendItem color="#27AE60" label="Evolución del peso" />
        {activa && <LegendItem color="#D94F3D" label="Categoría actual" dashed />}
        {activa && <LegendItem color="#F57F17" label="Próximo pesaje" />}
        {completadas.length > 0 && (
          <LegendItem color="#6B7280" label="Pesajes anteriores" dashed />
        )}
      </div>
    </div>
  )
}
