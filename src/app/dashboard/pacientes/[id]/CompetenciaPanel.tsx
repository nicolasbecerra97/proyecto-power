import { calcSemaforo, calcPctPorBajar, SEMAFORO_STYLES, semaforoLabel } from '@/lib/semaforo'

type Competencia = {
  id: string
  torneo: string
  fecha_pesaje: string
  categoria_peso: number
  notas: string | null
}

type Props = {
  competencia: Competencia
  pesoActual: number
  velocidadReciente: number | null
}

function formatFecha(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function semanasRestantes(fechaPesaje: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const pesaje = new Date(fechaPesaje + 'T12:00:00')
  const days = Math.ceil((pesaje.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(0, Math.round(days / 7))
}

function MetricCard({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="bg-gray-50 rounded-lg px-4 py-3 text-center">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-lg font-bold text-gray-900 leading-none">
        {value}
        {unit && <span className="text-xs font-normal text-gray-400 ml-0.5">{unit}</span>}
      </p>
    </div>
  )
}

export default function CompetenciaPanel({ competencia, pesoActual, velocidadReciente }: Props) {
  const kgPorBajar = parseFloat((pesoActual - competencia.categoria_peso).toFixed(3))
  const pct = calcPctPorBajar(pesoActual, competencia.categoria_peso)
  const color = calcSemaforo(pesoActual, competencia.categoria_peso)
  const s = SEMAFORO_STYLES[color]
  const semanas = semanasRestantes(competencia.fecha_pesaje)
  const velNecesaria = semanas > 0 && kgPorBajar > 0
    ? parseFloat((kgPorBajar / semanas).toFixed(2))
    : null

  const barWidth = color === 'azul' ? 0 : Math.min(100, Math.max(2, pct * 10))

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            <p className="text-sm font-semibold text-gray-900">{competencia.torneo}</p>
          </div>
          <p className="text-xs text-gray-400 ml-6">Pesaje: {formatFecha(competencia.fecha_pesaje)}</p>
        </div>
        {/* Semaphore badge */}
        <span
          className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{ backgroundColor: s.bg, color: s.text }}
        >
          {semaforoLabel(color, pct)}
        </span>
      </div>

      {/* 4 metrics */}
      <div className="grid grid-cols-4 gap-2">
        <MetricCard label="Peso actual" value={parseFloat(String(pesoActual))} unit="kg" />
        <MetricCard label="Categoría" value={competencia.categoria_peso} unit="kg" />
        <MetricCard
          label="Por bajar"
          value={kgPorBajar > 0 ? `${parseFloat(kgPorBajar.toFixed(3))} kg` : 'En cat.'}
        />
        <MetricCard label="Semanas" value={semanas} />
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-xs text-gray-500">
            {color === 'azul' ? 'Ya está en categoría' : `${pct.toFixed(1)}% por encima del límite`}
          </p>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${barWidth}%`, backgroundColor: s.dot }}
          />
        </div>
      </div>

      {/* Velocity */}
      {(velNecesaria !== null || velocidadReciente !== null) && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          {velNecesaria !== null && (
            <div className="text-center">
              <p className="text-xs text-gray-400 mb-0.5">Necesita bajar</p>
              <p className="text-sm font-semibold text-gray-900">
                {velNecesaria} <span className="text-xs font-normal text-gray-400">kg/sem</span>
              </p>
            </div>
          )}
          {velocidadReciente !== null && (
            <div className="text-center">
              <p className="text-xs text-gray-400 mb-0.5">Velocidad reciente</p>
              <p
                className="text-sm font-semibold"
                style={{ color: velocidadReciente <= 0 ? '#27AE60' : '#D94F3D' }}
              >
                {velocidadReciente > 0 ? '+' : ''}{velocidadReciente}{' '}
                <span className="text-xs font-normal text-gray-400">kg/sem</span>
              </p>
            </div>
          )}
        </div>
      )}

      {/* Notes */}
      {competencia.notas && (
        <p className="text-xs text-gray-400 italic">{competencia.notas}</p>
      )}
    </div>
  )
}
