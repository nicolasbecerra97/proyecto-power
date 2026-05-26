import { calcSemaforo, calcPctPorBajar, calcBadgeLabel, SEMAFORO_STYLES } from '@/lib/semaforo'
import type { SemaforoColor } from '@/lib/semaforo'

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

const ICONS: Record<SemaforoColor, string> = {
  rojo:     '⚠️',
  amarillo: '⏱',
  verde:    '✓',
  azul:     '↑',
}

function MetricCard({
  label,
  value,
  unit,
  valueColor,
}: {
  label: string
  value: string | number
  unit?: string
  valueColor: string
}) {
  return (
    <div className="rounded-lg px-3 py-3 text-center border border-gray-100 bg-white">
      <p className="text-[11px] text-gray-400 mb-1.5 leading-none">{label}</p>
      <p className="text-base font-bold leading-none" style={{ color: valueColor }}>
        {value}
        {unit && <span className="text-[11px] font-normal text-gray-400 ml-0.5">{unit}</span>}
      </p>
    </div>
  )
}

export default function CompetenciaPanel({ competencia, pesoActual, velocidadReciente }: Props) {
  const kgDiff = parseFloat((pesoActual - competencia.categoria_peso).toFixed(3))
  const esBajar = kgDiff > 0
  const margen = parseFloat(Math.abs(kgDiff).toFixed(3))

  const pct = calcPctPorBajar(pesoActual, competencia.categoria_peso)
  const color = calcSemaforo(pesoActual, competencia.categoria_peso)
  const s = SEMAFORO_STYLES[color]
  const semanas = semanasRestantes(competencia.fecha_pesaje)

  const velNecesaria = esBajar && semanas > 0
    ? parseFloat((kgDiff / semanas).toFixed(2))
    : null

  const barWidth = Math.min(100, Math.max(2, pct * 10))

  return (
    <div
      className="rounded-xl overflow-hidden shadow-sm"
      style={{
        border: '1px solid #e5e7eb',
        borderLeft: `4px solid ${s.borderLeft}`,
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-start justify-between gap-3"
        style={{ background: s.headerGradient }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-sm leading-none select-none">{ICONS[color]}</span>
            <p className="text-sm font-semibold text-gray-900 truncate">{competencia.torneo}</p>
          </div>
          <p className="text-xs text-gray-400 ml-5">Pesaje: {formatFecha(competencia.fecha_pesaje)}</p>
        </div>
        <span
          className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full text-white whitespace-nowrap"
          style={{ backgroundColor: s.solidBg }}
        >
          {calcBadgeLabel(pesoActual, competencia.categoria_peso)}
        </span>
      </div>

      {/* Body */}
      <div className="px-4 py-4 space-y-4 bg-white">
        {/* 4 metrics */}
        <div className="grid grid-cols-4 gap-2">
          <MetricCard
            label="Peso actual"
            value={parseFloat(String(pesoActual))}
            unit="kg"
            valueColor={s.solidBg}
          />
          <MetricCard
            label="Categoría"
            value={competencia.categoria_peso}
            unit="kg"
            valueColor={s.solidBg}
          />
          <MetricCard
            label={esBajar ? 'Por bajar' : 'Margen'}
            value={parseFloat(margen.toFixed(2))}
            unit="kg"
            valueColor={s.solidBg}
          />
          <MetricCard
            label="Semanas"
            value={semanas}
            valueColor={s.solidBg}
          />
        </div>

        {/* Status area */}
        {esBajar ? (
          /* Progress bar — needs to cut weight */
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs text-gray-500">{pct.toFixed(1)}% por encima del límite</p>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${barWidth}%`, backgroundColor: s.dot }}
              />
            </div>
          </div>
        ) : margen < 1 ? (
          /* Ajustado — less than 1 kg from limit */
          <div
            className="rounded-lg px-4 py-3 text-center text-sm font-semibold"
            style={{ backgroundColor: '#FFF3E0', color: '#F57F17' }}
          >
            ¡Ya está en categoría!
          </div>
        ) : (
          /* En rango / Margen amplio */
          <div
            className="rounded-lg px-4 py-3 text-center text-sm"
            style={{ backgroundColor: s.bg, color: s.text }}
          >
            <span className="font-semibold">{margen.toFixed(1)} kg</span> de margen · puede subir hasta{' '}
            <span className="font-semibold">{competencia.categoria_peso} kg</span>
          </div>
        )}

        {/* Velocity */}
        {(velNecesaria !== null || velocidadReciente !== null) && (
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-50">
            {velNecesaria !== null && (
              <div className="text-center">
                <p className="text-xs text-gray-400 mb-0.5">Necesita bajar</p>
                <p className="text-sm font-semibold text-gray-900">
                  {velNecesaria}{' '}
                  <span className="text-xs font-normal text-gray-400">kg/sem</span>
                </p>
              </div>
            )}
            {velocidadReciente !== null && (
              <div className="text-center">
                <p className="text-xs text-gray-400 mb-0.5">Velocidad reciente</p>
                <p
                  className="text-sm font-semibold"
                  style={{ color: velocidadReciente <= 0 ? '#2E7D32' : '#C62828' }}
                >
                  {velocidadReciente > 0 ? '↑ +' : '↓ '}{velocidadReciente}{' '}
                  <span className="text-xs font-normal text-gray-400">kg/sem</span>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Notes */}
        {competencia.notas && (
          <p className="text-xs text-gray-400 italic border-t border-gray-50 pt-3">
            {competencia.notas}
          </p>
        )}
      </div>
    </div>
  )
}
