'use client'

import { useState, useMemo, useTransition } from 'react'
import Link from 'next/link'
import BadgeEstado from '@/components/BadgeEstado'
import { cambiarEstadoPlan } from '@/app/actions/planes'
// PlanPDFData imported dynamically inside handleDownload to avoid circular type issues

// ─── Types ────────────────────────────────────────────────────────────────────

export type ItemPlanDB = {
  id: string
  opcion_id: string
  alimento_id: string | null
  nombre_alimento: string
  cantidad_gramos: number
  equivalencia_texto: string | null
  calorias: number | null
  proteinas: number | null
  carbohidratos: number | null
  grasas: number | null
  orden: number
}

export type OpcionConItems = {
  id: string
  plan_id: string
  nombre_comida: string
  orden: number
  numero_opcion: number
  tipo: string
  fase_entrenamiento: string | null
  total_calorias: number
  total_proteinas: number
  total_carbohidratos: number
  total_grasas: number
  items: ItemPlanDB[]
}

export type PlanDB = {
  id: string
  paciente_id: string
  nombre: string
  estado: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  consideraciones: string | null
  creado_en: string
}

export type PlanViewProps = {
  plan: PlanDB
  pacienteNombre: string
  pacienteObjetivoEspecifico: string | null
  id: string
  planId: string
  comidasData: Array<{ nombre: string; opciones: OpcionConItems[] }>
  entr: {
    pre: OpcionConItems[]
    intra: OpcionConItems[]
    post: OpcionConItems[]
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function fmt(v: number | null, decimals = 1) {
  if (v === null || v === undefined) return '—'
  return Number(v).toFixed(decimals)
}

// ─── MacroBar ─────────────────────────────────────────────────────────────────

function MacroBar({
  label,
  unit,
  current,
  goal,
  color,
  colorOver,
}: {
  label: string
  unit: string
  current: number
  goal: number | null
  color: string
  colorOver: string
}) {
  const pct = goal && goal > 0 ? Math.min((current / goal) * 100, 100) : 0
  const over = !!(goal && goal > 0 && current > goal)
  const activeColor = over ? colorOver : color

  return (
    <div className="flex-1 min-w-[130px]">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-xs font-medium text-gray-600 whitespace-nowrap">{label}</span>
        <span
          className="text-xs font-semibold tabular-nums whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {fmt(current, 0)}
          {goal ? ` / ${goal}` : ''}
          {unit}
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${pct || (current > 0 ? 4 : 0)}%`,
            backgroundColor: activeColor,
          }}
        />
      </div>
    </div>
  )
}

// ─── ItemTable ────────────────────────────────────────────────────────────────

function ItemTable({ items }: { items: ItemPlanDB[] }) {
  const sorted = [...items].sort((a, b) => a.orden - b.orden)
  const total = sorted.reduce(
    (acc, i) => {
      if (i.alimento_id === null) return acc
      return {
        kcal: acc.kcal + (Number(i.calorias) || 0),
        prot: acc.prot + (Number(i.proteinas) || 0),
        carb: acc.carb + (Number(i.carbohidratos) || 0),
        gras: acc.gras + (Number(i.grasas) || 0),
      }
    },
    { kcal: 0, prot: 0, carb: 0, gras: 0 }
  )

  if (sorted.length === 0) {
    return <p className="text-sm text-gray-300 italic">Sin alimentos registrados</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[480px]">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left text-xs font-medium text-gray-400 py-2 pr-3">Alimento</th>
            <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">g</th>
            <th className="text-left text-xs font-medium text-gray-400 py-2 px-2 hidden md:table-cell">
              Equivalencia
            </th>
            <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">kcal</th>
            <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">Prot</th>
            <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">Carb</th>
            <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">Gras</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {sorted.map((item) => {
            const isLibre = item.alimento_id === null
            if (isLibre) {
              return (
                <tr key={item.id}>
                  <td colSpan={7} className="py-1.5 pr-3">
                    <div className="flex items-center gap-2 rounded-md border-l-2 px-2.5 py-1.5" style={{ backgroundColor: '#FDF8F7', borderColor: '#D94F3D' }}>
                      <svg className="w-3.5 h-3.5 shrink-0" style={{ color: '#D94F3D' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span className="text-sm italic text-gray-700">{item.nombre_alimento}</span>
                    </div>
                  </td>
                </tr>
              )
            }
            return (
            <tr key={item.id}>
              <td className="py-2 pr-3 font-medium text-gray-900">{item.nombre_alimento}</td>
              <td className="py-2 px-2 text-right tabular-nums text-gray-600">
                {Number(item.cantidad_gramos)}
              </td>
              <td className="py-2 px-2 text-xs text-gray-400 hidden md:table-cell">
                {item.equivalencia_texto || <span className="text-gray-200">—</span>}
              </td>
              <td className="py-2 px-2 text-right tabular-nums text-gray-700">
                {fmt(item.calorias, 0)}
              </td>
              <td className="py-2 px-2 text-right tabular-nums text-gray-700">
                {fmt(item.proteinas)}
              </td>
              <td className="py-2 px-2 text-right tabular-nums text-gray-700">
                {fmt(item.carbohidratos)}
              </td>
              <td className="py-2 px-2 text-right tabular-nums text-gray-700">
                {fmt(item.grasas)}
              </td>
            </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-gray-100 bg-gray-50/60">
            <td className="py-2 pr-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Total
            </td>
            <td className="py-2 px-2" />
            <td className="py-2 px-2 hidden md:table-cell" />
            <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
              {total.kcal.toFixed(0)}
            </td>
            <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
              {total.prot.toFixed(1)}
            </td>
            <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
              {total.carb.toFixed(1)}
            </td>
            <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
              {total.gras.toFixed(1)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

// ─── OpcionTabs ───────────────────────────────────────────────────────────────

function OpcionTabs({
  opciones,
  selectedIdx,
  onSelect,
}: {
  opciones: OpcionConItems[]
  selectedIdx: number
  onSelect: (idx: number) => void
}) {
  if (opciones.length <= 1) return null
  return (
    <div className="flex gap-1">
      {opciones.map((op, idx) => (
        <button
          key={op.id}
          type="button"
          onClick={() => onSelect(idx)}
          className={`text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
            idx === selectedIdx
              ? 'bg-primary-soft text-primary'
              : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
          }`}
        >
          Opción {op.numero_opcion}
        </button>
      ))}
    </div>
  )
}

// ─── MealSection ──────────────────────────────────────────────────────────────

function MealSection({
  nombre,
  opciones,
  selectedIdx,
  onSelect,
}: {
  nombre: string
  opciones: OpcionConItems[]
  selectedIdx: number
  onSelect: (idx: number) => void
}) {
  const active = opciones[selectedIdx] ?? opciones[0]

  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-gray-900">{nombre}</h3>
        <OpcionTabs opciones={opciones} selectedIdx={selectedIdx} onSelect={onSelect} />
      </div>
      <div className="p-6">
        <ItemTable items={active.items} />
      </div>
    </section>
  )
}

// ─── EntrGroup ────────────────────────────────────────────────────────────────

function EntrGroup({
  label,
  opciones,
  selectedIdx,
  onSelect,
}: {
  label: string
  opciones: OpcionConItems[]
  selectedIdx: number
  onSelect: (idx: number) => void
}) {
  if (opciones.length === 0) return null
  const active = opciones[selectedIdx] ?? opciones[0]

  return (
    <div className="p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</h4>
        <OpcionTabs opciones={opciones} selectedIdx={selectedIdx} onSelect={onSelect} />
      </div>
      <ItemTable items={active.items} />
    </div>
  )
}

// ─── PlanView ─────────────────────────────────────────────────────────────────

export default function PlanView({
  plan,
  pacienteNombre,
  pacienteObjetivoEspecifico,
  id,
  planId,
  comidasData,
  entr,
}: PlanViewProps) {
  const [selectedTabs, setSelectedTabs] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {}
    for (const { nombre } of comidasData) initial[nombre] = 0
    initial['entr_pre'] = 0
    initial['entr_intra'] = 0
    initial['entr_post'] = 0
    return initial
  })

  const [isGenerating, setIsGenerating] = useState(false)
  const [estadoPlan, setEstadoPlan] = useState(plan.estado)
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [estadoError, setEstadoError] = useState<string | null>(null)
  const [isPendingEstado, startEstadoTransition] = useTransition()

  function handleActivar() {
    setEstadoError(null)
    startEstadoTransition(async () => {
      const result = await cambiarEstadoPlan(planId, id, 'activo')
      if (result.error) {
        setEstadoError(result.error)
      } else {
        setEstadoPlan('activo')
      }
    })
  }

  function handleArchivar() {
    setEstadoError(null)
    startEstadoTransition(async () => {
      const result = await cambiarEstadoPlan(planId, id, 'archivado')
      if (result.error) {
        setEstadoError(result.error)
      } else {
        setEstadoPlan('archivado')
        setConfirmArchive(false)
      }
    })
  }

  function setTab(key: string, idx: number) {
    setSelectedTabs((prev) => ({ ...prev, [key]: idx }))
  }

  async function handleDownload() {
    setIsGenerating(true)
    try {
      let logoBase64 = ''
      try {
        const res = await fetch('/images/logoGinoNutricion.png')
        if (res.ok) {
          const blob = await res.blob()
          logoBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result as string)
            reader.readAsDataURL(blob)
          })
        }
      } catch {}

      const { pdf } = await import('@react-pdf/renderer')
      const { PlanDocument } = await import('./PlanPDF')

      const data = {
        pacienteNombre,
        pacienteObjetivoEspecifico,
        plan,
        comidasData,
        entr,
        logoBase64,
      }

      const blob = await pdf(<PlanDocument data={data} />).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const date = new Date()
        .toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
        .replace(/\//g, '-')
      a.download = `Plan_${pacienteNombre}_${date}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } finally {
      setIsGenerating(false)
    }
  }

  const activeTotals = useMemo(() => {
    let kcal = 0, prot = 0, carb = 0, gras = 0

    for (const { nombre, opciones } of comidasData) {
      const op = opciones[selectedTabs[nombre] ?? 0]
      if (op) {
        kcal += Number(op.total_calorias) || 0
        prot += Number(op.total_proteinas) || 0
        carb += Number(op.total_carbohidratos) || 0
        gras += Number(op.total_grasas) || 0
      }
    }

    const entrPairs: [string, OpcionConItems[]][] = [
      ['entr_pre', entr.pre],
      ['entr_intra', entr.intra],
      ['entr_post', entr.post],
    ]
    for (const [key, fase] of entrPairs) {
      const op = fase[selectedTabs[key] ?? 0]
      if (op) {
        kcal += Number(op.total_calorias) || 0
        prot += Number(op.total_proteinas) || 0
        carb += Number(op.total_carbohidratos) || 0
        gras += Number(op.total_grasas) || 0
      }
    }

    return { kcal, prot, carb, gras }
  }, [selectedTabs, comidasData, entr])

  const hasGoals =
    plan.objetivo_calorias ||
    plan.objetivo_proteinas_g ||
    plan.objetivo_carbohidratos_g ||
    plan.objetivo_grasas_g
  const hasEntr = entr.pre.length > 0 || entr.intra.length > 0 || entr.post.length > 0

  return (
    <>
    {/* ── Sticky action bar ── */}
    <div className="sticky top-14 z-10 bg-white border-b border-gray-200 shadow-card relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Left: back + plan name */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/dashboard/pacientes/${id}`}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
              aria-label="Volver al perfil"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-gray-900 truncate">{plan.nombre}</span>
                <BadgeEstado estado={estadoPlan} className="px-2.5 py-0.5 shrink-0" />
              </div>
              <p className="text-xs text-gray-400 truncate">{pacienteNombre}</p>
            </div>
          </div>
          {/* Right: actions */}
          <div className="flex items-center gap-2 shrink-0">
            {confirmArchive ? (
              <div className="flex items-center gap-2">
                <p className="text-xs text-gray-500 hidden sm:block">¿Archivar este plan?</p>
                <button
                  type="button"
                  onClick={handleArchivar}
                  disabled={isPendingEstado}
                  className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-700 text-white hover:bg-gray-900 disabled:opacity-50 transition-colors"
                >
                  {isPendingEstado ? 'Archivando...' : 'Confirmar'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmArchive(false)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            ) : estadoPlan === 'activo' ? (
              <button
                type="button"
                onClick={() => setConfirmArchive(true)}
                disabled={isPendingEstado}
                className="flex items-center gap-1.5 border border-gray-200 text-gray-500 hover:bg-gray-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8l1 12a2 2 0 002 2h8a2 2 0 002-2L19 8" />
                </svg>
                <span className="hidden sm:inline">Archivar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleActivar}
                disabled={isPendingEstado}
                className="flex items-center gap-1.5 border border-[#27AE60] text-[#27AE60] hover:bg-[#E8F5E9] text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="hidden sm:inline">{isPendingEstado ? 'Activando...' : 'Activar plan'}</span>
              </button>
            )}
            <Link
              href={`/dashboard/pacientes/${id}/planes/${planId}/editar`}
              className="flex items-center gap-1.5 border border-primary text-primary hover:bg-primary-soft text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <span className="hidden sm:inline">Editar plan</span>
            </Link>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isGenerating}
              className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm ${
                isGenerating
                  ? 'bg-primary/60 text-white cursor-not-allowed'
                  : 'bg-primary hover:bg-primary-dark text-white'
              }`}
            >
              {isGenerating ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              )}
              <span className="hidden sm:inline">{isGenerating ? 'Generando...' : 'Generar PDF'}</span>
            </button>
          </div>
          {estadoError && (
            <p className="absolute bottom-0 right-4 text-xs text-[#D94F3D] bg-[#FDECEA] px-3 py-1 rounded-b-lg">
              {estadoError}
            </p>
          )}
        </div>
      </div>
    </div>

    <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-5">
      {/* ── Header ── */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h1 className="text-[22px] font-bold text-gray-900 truncate">{plan.nombre}</h1>
          <BadgeEstado estado={estadoPlan} className="px-3 py-1 shrink-0" />
        </div>
        <p className="text-sm text-gray-500">
          {pacienteNombre} · Creado el {formatFecha(plan.creado_en)}
        </p>
      </div>

      {/* ── Macro summary — sticky below navbar + action bar ── */}
      {(hasGoals || activeTotals.kcal > 0) && (
        <div className="sticky top-28 z-40 bg-white border-b border-gray-200 shadow-md -mx-4 sm:-mx-8 px-4 sm:px-8 py-3 sm:py-4">
          <h2 className="hidden sm:block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Macros del plan
            <span className="normal-case font-normal text-gray-400 ml-1.5">
              (opciones seleccionadas)
            </span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            <MacroBar
              label="Calorías"
              unit=" kcal"
              current={activeTotals.kcal}
              goal={plan.objetivo_calorias}
              color="#E67E22"
              colorOver="#AF600A"
            />
            <MacroBar
              label="Proteínas"
              unit="g"
              current={activeTotals.prot}
              goal={plan.objetivo_proteinas_g}
              color="#2980B9"
              colorOver="#1A5276"
            />
            <MacroBar
              label="Carbohidratos"
              unit="g"
              current={activeTotals.carb}
              goal={plan.objetivo_carbohidratos_g}
              color="#27AE60"
              colorOver="#1D8348"
            />
            <MacroBar
              label="Grasas"
              unit="g"
              current={activeTotals.gras}
              goal={plan.objetivo_grasas_g}
              color="#8E44AD"
              colorOver="#6C3483"
            />
          </div>
        </div>
      )}

      {/* ── Comidas regulares ── */}
      {comidasData.map(({ nombre, opciones }) => (
        <MealSection
          key={nombre}
          nombre={nombre}
          opciones={opciones}
          selectedIdx={selectedTabs[nombre] ?? 0}
          onSelect={(idx) => setTab(nombre, idx)}
        />
      ))}

      {/* ── Merienda Entrenamiento ── */}
      {hasEntr && (
        <section className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-900">Merienda Entrenamiento</h3>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
              Días de entreno
            </span>
          </div>
          <div className="divide-y divide-gray-50">
            <EntrGroup
              label="Pre entrenamiento"
              opciones={entr.pre}
              selectedIdx={selectedTabs['entr_pre'] ?? 0}
              onSelect={(idx) => setTab('entr_pre', idx)}
            />
            <EntrGroup
              label="Intra entrenamiento"
              opciones={entr.intra}
              selectedIdx={selectedTabs['entr_intra'] ?? 0}
              onSelect={(idx) => setTab('entr_intra', idx)}
            />
            <EntrGroup
              label="Post entrenamiento"
              opciones={entr.post}
              selectedIdx={selectedTabs['entr_post'] ?? 0}
              onSelect={(idx) => setTab('entr_post', idx)}
            />
          </div>
        </section>
      )}

      {/* ── Consideraciones ── */}
      {plan.consideraciones && (() => {
        const KEYS = ['peso_alimentos','carnes','vegetales','condimentos','frutas','infusiones','otras'] as const
        const LABELS: Record<string, string> = {
          peso_alimentos: 'Peso de los alimentos',
          carnes: 'Carnes',
          vegetales: 'Vegetales',
          condimentos: 'Condimentos',
          frutas: 'Frutas',
          infusiones: 'Infusiones',
          otras: 'Otras consideraciones',
        }
        let sections: Record<string, string> | null = null
        try {
          const p = JSON.parse(plan.consideraciones!)
          if (typeof p === 'object' && p !== null && !Array.isArray(p)) sections = p
        } catch {}

        return (
          <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
              Consideraciones generales
            </h3>
            {sections ? (
              <div className="space-y-4">
                {KEYS.filter((k) => sections![k]?.trim()).map((k) => (
                  <div key={k} className="border-l-2 border-primary pl-3">
                    <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-1">
                      {LABELS[k]}
                    </p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                      {sections![k]}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {plan.consideraciones}
              </p>
            )}
          </section>
        )
      })()}

      {/* ── Actions ── */}
      <div className="flex items-center gap-3 pt-1 pb-8">
        <Link
          href={`/dashboard/pacientes/${id}/planes/${planId}/editar`}
          className="flex items-center gap-2 border border-primary text-primary hover:bg-primary-soft text-sm font-medium px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
          Editar plan
        </Link>
        <button
          type="button"
          onClick={handleDownload}
          disabled={isGenerating}
          className={`flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors shadow-sm ${
            isGenerating
              ? 'bg-primary/60 text-white cursor-not-allowed'
              : 'bg-primary hover:bg-primary-dark text-white'
          }`}
        >
          {isGenerating ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
          )}
          {isGenerating ? 'Generando...' : 'Generar PDF'}
        </button>
      </div>
    </main>
    </>
  )
}
