'use client'

import { useState, useMemo } from 'react'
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

type Punto = {
  fecha: string      // "DD/MM" label
  fechaCompleta: string // "DD/MM/AAAA" for tooltip
  fechaISO: string
  peso: number
  diff: number | null
  color: string
}

type Period = 'todo' | '6m' | '3m' | '1m'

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

// ─── Custom tooltip ──────────────────────────────────────────────────────────

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: Punto }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md px-3 py-2.5 text-xs min-w-[130px]">
      <p className="text-gray-500 mb-1.5">{p.fechaCompleta}</p>
      <p className="text-gray-900 font-semibold text-sm">{p.peso} kg</p>
      {p.diff !== null && (
        <p className={`mt-1 font-medium ${p.diff < 0 ? 'text-[#27AE60]' : p.diff > 0 ? 'text-[#E53935]' : 'text-gray-400'}`}>
          {p.diff > 0 ? '+' : ''}{p.diff} kg
        </p>
      )}
      {p.diff === null && (
        <p className="mt-1 text-gray-400">Primer registro</p>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function PesoChart({
  registros,
  competenciaActiva,
}: {
  registros: Registro[]
  competenciaActiva?: { categoria_peso: number; fecha_pesaje: string } | null
}) {
  const [period, setPeriod] = useState<Period>('todo')

  // registros arrive newest-first; work oldest-first internally
  const allOrdered = useMemo(() => [...registros].reverse(), [registros])

  const filtered = useMemo(() => {
    if (period === 'todo') return allOrdered
    const months = period === '6m' ? 6 : period === '3m' ? 3 : 1
    const cutoff = subMonths(new Date(), months).toISOString().slice(0, 10)
    return allOrdered.filter((r) => r.fecha >= cutoff)
  }, [allOrdered, period])

  const puntos: Punto[] = useMemo(() =>
    filtered.map((r, i) => {
      const prev = filtered[i - 1]
      const diff = prev ? +(r.peso_kg - prev.peso_kg).toFixed(3) : null
      let color = '#9E9E9E'
      if (prev) color = r.peso_kg <= prev.peso_kg ? '#27AE60' : '#E53935'
      return {
        fecha: formatFechaCorta(r.fecha),
        fechaCompleta: formatFechaCompleta(r.fecha),
        fechaISO: r.fecha,
        peso: r.peso_kg,
        diff,
        color,
      }
    }),
  [filtered])

  if (puntos.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-gray-400">
        Sin datos en este período
      </div>
    )
  }

  const weights = puntos.map((p) => p.peso)
  const allWeights = competenciaActiva
    ? [...weights, competenciaActiva.categoria_peso]
    : weights
  const minW = Math.min(...allWeights)
  const maxW = Math.max(...allWeights)
  const padding = Math.max((maxW - minW) * 0.3, 1)
  const domainMin = Math.floor(minW - padding)
  const domainMax = Math.ceil(maxW + padding)

  const pesajeFechaCorta = competenciaActiva
    ? formatFechaCorta(competenciaActiva.fecha_pesaje)
    : null

  return (
    <div>
      {/* Period selector */}
      <div className="flex items-center gap-1 mb-4">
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

      {/* Chart */}
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={puntos} margin={{ top: competenciaActiva ? 28 : 8, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
          <XAxis
            dataKey="fecha"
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
          <Line
            type="monotone"
            dataKey="peso"
            stroke="#27AE60"
            strokeWidth={2}
            dot={(props) => {
              const { cx, cy, index } = props
              const color = puntos[index]?.color ?? '#9E9E9E'
              return (
                <Dot
                  key={`dot-${index}`}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={color}
                  stroke="#fff"
                  strokeWidth={1.5}
                />
              )
            }}
            activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
          />
          {competenciaActiva && (
            <>
              {/* Categoría — línea horizontal roja */}
              <ReferenceLine
                y={competenciaActiva.categoria_peso}
                stroke="#D94F3D"
                strokeDasharray="5 3"
                strokeWidth={1.5}
                label={(props: { viewBox?: { x?: number; y?: number } }) => (
                  <text
                    x={(props.viewBox?.x ?? 0) + 4}
                    y={(props.viewBox?.y ?? 0) - 4}
                    fill="#D94F3D"
                    fontSize={10}
                    fontWeight="500"
                  >
                    {`Cat: ${competenciaActiva.categoria_peso}kg`}
                  </text>
                )}
              />
              {/* Pesaje — línea vertical naranja */}
              {pesajeFechaCorta && (
                <ReferenceLine
                  x={pesajeFechaCorta}
                  stroke="#F57F17"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  label={(props: { viewBox?: { x?: number; y?: number } }) => (
                    <text
                      x={(props.viewBox?.x ?? 0) + 4}
                      y={(props.viewBox?.y ?? 0) + 14}
                      fill="#F57F17"
                      fontSize={11}
                      fontWeight="500"
                    >
                      {`Pesaje: ${formatFechaCompleta(competenciaActiva.fecha_pesaje)}`}
                    </text>
                  )}
                />
              )}
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
