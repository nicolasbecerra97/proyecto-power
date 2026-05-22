'use client'

import { useState, useEffect, useRef, useMemo, useTransition } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { guardarPlan, editarPlan } from '@/app/actions/planes'
import type { OpcionInput } from '@/app/actions/planes'
import ImportarPlanModal from './ImportarPlanModal'
import type { ImportedPlanData } from './ImportarPlanModal'

// ─── Types ────────────────────────────────────────────────────────────────────

type AlimentoDB = {
  id: string
  nombre: string
  marca: string | null
  calorias_100g: number
  proteinas_100g: number
  carbohidratos_100g: number
  grasas_100g: number
  equivalencia_comun: string | null
}

type FoodItem = {
  _id: string
  alimento_id: string | null
  nombre_alimento: string
  cantidad_gramos: string
  equivalencia_texto: string
  calorias_100g: number
  proteinas_100g: number
  carbohidratos_100g: number
  grasas_100g: number
  isLibre: boolean
}

type Opcion = {
  _id: string
  items: FoodItem[]
}

type MealSection = {
  opciones: Opcion[]
  activeTab: number
}

type ConsideracionesData = {
  peso_alimentos: string
  carnes: string
  vegetales: string
  condimentos: string
  frutas: string
  infusiones: string
  otras: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2)

function emptyItem(): FoodItem {
  return {
    _id: uid(),
    alimento_id: null,
    nombre_alimento: '',
    cantidad_gramos: '',
    equivalencia_texto: '',
    calorias_100g: 0,
    proteinas_100g: 0,
    carbohidratos_100g: 0,
    grasas_100g: 0,
    isLibre: false,
  }
}

function emptyLibreItem(): FoodItem {
  return {
    _id: uid(),
    alimento_id: null,
    nombre_alimento: '',
    cantidad_gramos: '0',
    equivalencia_texto: '',
    calorias_100g: 0,
    proteinas_100g: 0,
    carbohidratos_100g: 0,
    grasas_100g: 0,
    isLibre: true,
  }
}

function emptyOpcion(): Opcion {
  return { _id: uid(), items: [emptyItem()] }
}

function emptyMeal(): MealSection {
  return { opciones: [emptyOpcion()], activeTab: 0 }
}

function emptyConsid(): ConsideracionesData {
  return { peso_alimentos: '', carnes: '', vegetales: '', condimentos: '', frutas: '', infusiones: '', otras: '' }
}

function calcItem(item: FoodItem) {
  const g = parseFloat(item.cantidad_gramos) || 0
  return {
    kcal: +((item.calorias_100g * g) / 100).toFixed(1),
    prot: +((item.proteinas_100g * g) / 100).toFixed(1),
    carb: +((item.carbohidratos_100g * g) / 100).toFixed(1),
    gras: +((item.grasas_100g * g) / 100).toFixed(1),
  }
}

function sumOpcion(opcion: Opcion) {
  return opcion.items.reduce(
    (acc, item) => {
      const m = calcItem(item)
      return {
        kcal: acc.kcal + m.kcal,
        prot: acc.prot + m.prot,
        carb: acc.carb + m.carb,
        gras: acc.gras + m.gras,
      }
    },
    { kcal: 0, prot: 0, carb: 0, gras: 0 }
  )
}

const COMIDAS_REGULARES = [
  { nombre: 'Desayuno', orden: 1 },
  { nombre: 'Almuerzo', orden: 2 },
  { nombre: 'Merienda', orden: 3 },
  { nombre: 'Cena', orden: 4 },
]

const FASES_ENTRENAMIENTO: { key: 'pre' | 'intra' | 'post'; label: string }[] = [
  { key: 'pre', label: 'Pre entrenamiento' },
  { key: 'intra', label: 'Intra entrenamiento' },
  { key: 'post', label: 'Post entrenamiento' },
]

// ─── FoodSearchInput ──────────────────────────────────────────────────────────

function FoodSearchInput({
  item,
  onSelect,
  onClear,
}: {
  item: FoodItem
  onSelect: (food: AlimentoDB) => void
  onClear: () => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AlimentoDB[]>([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const supabase = useMemo(() => createClient(), [])

  // Close on click outside, Escape, scroll, or resize
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        inputRef.current?.contains(e.target as Node) ||
        dropdownRef.current?.contains(e.target as Node)
      ) return
      setOpen(false)
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    function handleScrollOrResize() {
      if (inputRef.current) {
        const r = inputRef.current.getBoundingClientRect()
        setDropdownStyle((prev) => ({
          ...prev,
          top: r.bottom + 4,
          left: r.left,
          minWidth: Math.max(r.width, 320),
        }))
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [])

  function pinDropdown() {
    if (!inputRef.current) return
    const r = inputRef.current.getBoundingClientRect()
    setDropdownStyle({
      position: 'fixed',
      top: r.bottom + 4,
      left: r.left,
      minWidth: Math.max(r.width, 320),
      zIndex: 9999,
      maxHeight: '320px',
      overflowY: 'auto',
    })
  }

  useEffect(() => {
    if (query.length < 2) {
      setResults([])
      setOpen(false)
      return
    }
    setSearching(true)
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('alimentos')
        .select(
          'id, nombre, marca, calorias_100g, proteinas_100g, carbohidratos_100g, grasas_100g, equivalencia_comun'
        )
        .ilike('nombre', `%${query}%`)
        .eq('activo', true)
        .not('calorias_100g', 'is', null)
        .not('proteinas_100g', 'is', null)
        .not('carbohidratos_100g', 'is', null)
        .not('grasas_100g', 'is', null)
        .limit(8)
      setResults((data as AlimentoDB[]) ?? [])
      pinDropdown()
      setOpen(true)
      setSearching(false)
    }, 300)
    return () => clearTimeout(timer)
  }, [query, supabase])

  if (item.alimento_id) {
    return (
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-sm text-gray-900 break-words flex-1 leading-snug" title={item.nombre_alimento}>{item.nombre_alimento}</span>
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 text-gray-300 hover:text-red-400 transition-colors"
          title="Quitar alimento"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    )
  }

  const dropdown =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="bg-white border border-gray-200 rounded-lg shadow-2xl"
          >
            {results.length > 0
              ? results.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      onSelect(a)
                      setQuery('')
                      setOpen(false)
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                  >
                    <p className="text-sm font-medium text-gray-900 truncate">{a.nombre}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {a.marca ? `${a.marca} · ` : ''}
                      <span className="font-medium text-gray-600">{a.calorias_100g} kcal</span>
                      {' · '}P {a.proteinas_100g}g · C {a.carbohidratos_100g}g · G {a.grasas_100g}g
                    </p>
                  </button>
                ))
              : !searching && query.length >= 2 && (
                  <p className="px-3 py-3 text-sm text-gray-400">
                    Sin resultados para &ldquo;{query}&rdquo;
                  </p>
                )}
          </div>,
          document.body
        )
      : null

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => {
          if (results.length > 0) {
            pinDropdown()
            setOpen(true)
          }
        }}
        placeholder="Buscar alimento..."
        className="w-full text-sm text-gray-900 border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400"
      />
      {searching && (
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
          <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {dropdown}
    </div>
  )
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
  goal: number
  color: string
  colorOver: string
}) {
  const pct = goal > 0 ? Math.min((current / goal) * 100, 100) : 0
  const over = goal > 0 && current > goal
  const activeColor = over ? colorOver : color

  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between mb-1 sm:mb-1.5 gap-1">
        <span className="text-[10px] sm:text-xs font-medium text-gray-500 truncate">{label}</span>
        <span
          className="text-xs font-semibold tabular-nums whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {current.toFixed(0)}
          {goal > 0 ? `/${goal}` : ''}
          <span className="text-[10px] font-normal text-gray-400 ml-0.5">{unit.trim()}</span>
        </span>
      </div>
      <div className="h-1.5 sm:h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: activeColor }}
        />
      </div>
    </div>
  )
}

// ─── OpcionContent ────────────────────────────────────────────────────────────

function OpcionContent({
  opcion,
  onAddItem,
  onAddLibreItem,
  onUpdateItem,
  onRemoveItem,
}: {
  opcion: Opcion
  onAddItem: () => void
  onAddLibreItem: () => void
  onUpdateItem: (itemId: string, updates: Partial<FoodItem>) => void
  onRemoveItem: (itemId: string) => void
}) {
  const totals = sumOpcion(opcion)
  const hasValues = opcion.items.some(
    (i) => i.alimento_id && parseFloat(i.cantidad_gramos) > 0
  )

  return (
    <div>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left text-xs font-medium text-gray-400 py-2 pr-3 w-[280px]">
                Alimento
              </th>
              <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-20">
                Gramos
              </th>
              <th className="text-left text-xs font-medium text-gray-400 py-2 px-2 w-44 hidden lg:table-cell">
                Equivalencia
              </th>
              <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">
                kcal
              </th>
              <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">
                Prot
              </th>
              <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">
                Carb
              </th>
              <th className="text-right text-xs font-medium text-gray-400 py-2 px-2 w-14">
                Gras
              </th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {opcion.items.map((item) => {
              if (item.isLibre) {
                return (
                  <tr key={item._id} className="group">
                    <td className="py-1.5 pr-3">
                      <div className="flex items-center gap-2 min-w-0 rounded-md border-l-2 px-2.5 py-1" style={{ backgroundColor: '#FDF8F7', borderColor: '#D94F3D' }}>
                        <svg className="w-3.5 h-3.5 shrink-0" style={{ color: '#D94F3D' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <input
                          type="text"
                          value={item.nombre_alimento}
                          onChange={(e) => onUpdateItem(item._id, { nombre_alimento: e.target.value })}
                          placeholder="Ej: Fruta a elección..."
                          className="flex-1 text-sm italic bg-transparent border-none focus:outline-none focus:ring-0 placeholder:text-gray-400"
                          style={{ color: item.nombre_alimento ? '#343A40' : undefined }}
                        />
                      </div>
                    </td>
                    <td className="py-1.5 px-2 text-right tabular-nums text-gray-200 text-sm">—</td>
                    <td className="py-1.5 px-2 hidden lg:table-cell" />
                    <td className="py-1.5 px-2 text-right tabular-nums text-gray-200 text-sm">—</td>
                    <td className="py-1.5 px-2 text-right tabular-nums text-gray-200 text-sm">—</td>
                    <td className="py-1.5 px-2 text-right tabular-nums text-gray-200 text-sm">—</td>
                    <td className="py-1.5 px-2 text-right tabular-nums text-gray-200 text-sm">—</td>
                    <td className="py-1.5 pl-1">
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item._id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all"
                        title="Quitar indicación"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                )
              }
              const m = calcItem(item)
              return (
                <tr key={item._id} className="group">
                  <td className="py-1.5 pr-3">
                    <FoodSearchInput
                      item={item}
                      onSelect={(food) =>
                        onUpdateItem(item._id, {
                          alimento_id: food.id,
                          nombre_alimento: food.nombre,
                          equivalencia_texto: food.equivalencia_comun ?? '',
                          calorias_100g: food.calorias_100g,
                          proteinas_100g: food.proteinas_100g,
                          carbohidratos_100g: food.carbohidratos_100g,
                          grasas_100g: food.grasas_100g,
                        })
                      }
                      onClear={() =>
                        onUpdateItem(item._id, {
                          alimento_id: null,
                          nombre_alimento: '',
                          equivalencia_texto: '',
                          calorias_100g: 0,
                          proteinas_100g: 0,
                          carbohidratos_100g: 0,
                          grasas_100g: 0,
                        })
                      }
                    />
                  </td>
                  <td className="py-1.5 px-2">
                    <input
                      type="number"
                      value={item.cantidad_gramos}
                      onChange={(e) =>
                        onUpdateItem(item._id, { cantidad_gramos: e.target.value })
                      }
                      min="0"
                      step="0.5"
                      placeholder="0"
                      className="w-full text-right text-sm text-gray-900 border border-gray-200 rounded-md px-2 py-1.5 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] placeholder:text-gray-400 bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </td>
                  <td className="py-1.5 px-2 w-44 hidden lg:table-cell" title={item.equivalencia_texto || undefined}>
                    <input
                      type="text"
                      value={item.equivalencia_texto}
                      onChange={(e) =>
                        onUpdateItem(item._id, { equivalencia_texto: e.target.value })
                      }
                      placeholder="ej: 1 taza"
                      className="w-full text-sm text-gray-900 border border-gray-200 rounded-md px-2 py-1.5 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] placeholder:text-gray-400 bg-white"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right text-sm text-gray-700 tabular-nums">
                    {m.kcal > 0 ? m.kcal : <span className="text-gray-200">—</span>}
                  </td>
                  <td className="py-1.5 px-2 text-right text-sm text-gray-700 tabular-nums">
                    {m.prot > 0 ? m.prot : <span className="text-gray-200">—</span>}
                  </td>
                  <td className="py-1.5 px-2 text-right text-sm text-gray-700 tabular-nums">
                    {m.carb > 0 ? m.carb : <span className="text-gray-200">—</span>}
                  </td>
                  <td className="py-1.5 px-2 text-right text-sm text-gray-700 tabular-nums">
                    {m.gras > 0 ? m.gras : <span className="text-gray-200">—</span>}
                  </td>
                  <td className="py-1.5 pl-1">
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item._id)}
                      className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all"
                      title="Quitar fila"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
          {hasValues && (
            <tfoot>
              <tr className="border-t-2 border-gray-100 bg-gray-50/60">
                <td className="py-2 pr-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Total
                </td>
                <td className="py-2 px-2" />
                <td className="py-2 px-2 hidden lg:table-cell" />
                <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
                  {totals.kcal.toFixed(0)}
                </td>
                <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
                  {totals.prot.toFixed(1)}
                </td>
                <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
                  {totals.carb.toFixed(1)}
                </td>
                <td className="py-2 px-2 text-right text-xs font-bold text-gray-900 tabular-nums">
                  {totals.gras.toFixed(1)}
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={onAddItem}
          className="flex items-center gap-1.5 text-xs text-primary hover:text-primary-dark font-medium transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Agregar alimento
        </button>
        <button
          type="button"
          onClick={onAddLibreItem}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 font-medium transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Agregar indicación
        </button>
      </div>
    </div>
  )
}

// ─── MealSectionCard ──────────────────────────────────────────────────────────

function MealSectionCard({
  title,
  section,
  onSetActiveTab,
  onAddOpcion,
  onAddItem,
  onAddLibreItem,
  onUpdateItem,
  onRemoveItem,
}: {
  title: string
  section: MealSection
  onSetActiveTab: (idx: number) => void
  onAddOpcion: () => void
  onAddItem: (opcionIdx: number) => void
  onAddLibreItem: (opcionIdx: number) => void
  onUpdateItem: (opcionIdx: number, itemId: string, updates: Partial<FoodItem>) => void
  onRemoveItem: (opcionIdx: number, itemId: string) => void
}) {
  const activeOpcion = section.opciones[section.activeTab]

  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onAddOpcion}
            className="flex items-center gap-1 text-xs text-primary hover:text-primary-dark font-medium transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nueva opción
          </button>
        </div>
        <div className="flex gap-1 mt-3 flex-wrap">
          {section.opciones.map((op, idx) => (
            <button
              key={op._id}
              type="button"
              onClick={() => onSetActiveTab(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                section.activeTab === idx
                  ? 'bg-primary-soft text-primary'
                  : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
              }`}
            >
              Opción {idx + 1}
            </button>
          ))}
        </div>
      </div>
      <div className="p-6">
        {activeOpcion && (
          <OpcionContent
            opcion={activeOpcion}
            onAddItem={() => onAddItem(section.activeTab)}
            onAddLibreItem={() => onAddLibreItem(section.activeTab)}
            onUpdateItem={(itemId, updates) =>
              onUpdateItem(section.activeTab, itemId, updates)
            }
            onRemoveItem={(itemId) => onRemoveItem(section.activeTab, itemId)}
          />
        )}
      </div>
    </section>
  )
}

// ─── EntrenamientoSection ─────────────────────────────────────────────────────

function EntrenamientoSection({
  fases,
  onSetActiveTab,
  onAddOpcion,
  onAddItem,
  onAddLibreItem,
  onUpdateItem,
  onRemoveItem,
}: {
  fases: Record<'pre' | 'intra' | 'post', MealSection>
  onSetActiveTab: (fase: 'pre' | 'intra' | 'post', idx: number) => void
  onAddOpcion: (fase: 'pre' | 'intra' | 'post') => void
  onAddItem: (fase: 'pre' | 'intra' | 'post', opcionIdx: number) => void
  onAddLibreItem: (fase: 'pre' | 'intra' | 'post', opcionIdx: number) => void
  onUpdateItem: (
    fase: 'pre' | 'intra' | 'post',
    opcionIdx: number,
    itemId: string,
    updates: Partial<FoodItem>
  ) => void
  onRemoveItem: (fase: 'pre' | 'intra' | 'post', opcionIdx: number, itemId: string) => void
}) {
  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-900">Merienda Entrenamiento</span>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
            Días de entreno
          </span>
        </div>
      </div>

      <div className="divide-y divide-gray-50">
        {FASES_ENTRENAMIENTO.map(({ key, label }) => {
          const section = fases[key]
          const activeOpcion = section.opciones[section.activeTab]

          return (
            <div key={key} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  {label}
                </h4>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1 flex-wrap">
                    {section.opciones.map((op, idx) => (
                      <button
                        key={op._id}
                        type="button"
                        onClick={() => onSetActiveTab(key, idx)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                          section.activeTab === idx
                            ? 'bg-primary-soft text-primary'
                            : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        Op. {idx + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddOpcion(key)}
                    className="flex items-center gap-1 text-xs text-primary hover:text-primary-dark font-medium transition-colors"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                    Nueva opción
                  </button>
                </div>
              </div>

              {activeOpcion && (
                <OpcionContent
                  opcion={activeOpcion}
                  onAddItem={() => onAddItem(key, section.activeTab)}
                  onAddLibreItem={() => onAddLibreItem(key, section.activeTab)}
                  onUpdateItem={(itemId, updates) =>
                    onUpdateItem(key, section.activeTab, itemId, updates)
                  }
                  onRemoveItem={(itemId) => onRemoveItem(key, section.activeTab, itemId)}
                />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

// ─── PlanBuilder (main export) ────────────────────────────────────────────────

const CONSIDER_SECTIONS: Array<{ key: keyof ConsideracionesData; label: string; placeholder: string }> = [
  { key: 'peso_alimentos', label: 'Peso de los alimentos', placeholder: 'Instrucciones sobre cómo pesar los alimentos...' },
  { key: 'carnes',         label: 'Carnes',                placeholder: 'Cortes magros recomendados...' },
  { key: 'vegetales',      label: 'Vegetales',             placeholder: 'Indicaciones sobre vegetales...' },
  { key: 'condimentos',    label: 'Condimentos',           placeholder: 'Condimentos permitidos y reemplazos...' },
  { key: 'frutas',         label: 'Frutas',                placeholder: 'Equivalencias de porciones de fruta...' },
  { key: 'infusiones',     label: 'Infusiones',            placeholder: 'Indicaciones sobre infusiones...' },
  { key: 'otras',          label: 'Otras consideraciones', placeholder: 'Indicaciones adicionales...' },
]

export type PlanBuilderInitialData = {
  planId: string
  nombre: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  consideraciones: string
  comidas: Record<string, MealSection>
  entrenamiento: Record<'pre' | 'intra' | 'post', MealSection>
}

const inputCls =
  'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

export default function PlanBuilder({
  pacienteId,
  pacienteNombre,
  pacienteObjetivo,
  initialData,
}: {
  pacienteId: string
  pacienteNombre: string
  pacienteObjetivo: string | null
  initialData?: PlanBuilderInitialData
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const editMode = !!initialData?.planId
  const [showImportModal, setShowImportModal] = useState(false)

  // Plan metadata
  const [nombre, setNombre] = useState(initialData?.nombre ?? '')
  const [goalKcal, setGoalKcal] = useState(initialData?.objetivo_calorias?.toString() ?? '')
  const [goalProt, setGoalProt] = useState(initialData?.objetivo_proteinas_g?.toString() ?? '')
  const [goalCarb, setGoalCarb] = useState(initialData?.objetivo_carbohidratos_g?.toString() ?? '')
  const [goalGras, setGoalGras] = useState(initialData?.objetivo_grasas_g?.toString() ?? '')
  const [consid, setConsid] = useState<ConsideracionesData>(() => {
    const raw = initialData?.consideraciones ?? ''
    if (!raw.trim()) return emptyConsid()
    try {
      const parsed = JSON.parse(raw)
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return { ...emptyConsid(), ...parsed }
      }
    } catch {}
    return { ...emptyConsid(), otras: raw }
  })

  // Comidas state
  const [comidas, setComidas] = useState<Record<string, MealSection>>(
    () =>
      initialData?.comidas ??
      Object.fromEntries(COMIDAS_REGULARES.map((c) => [c.nombre, emptyMeal()]))
  )

  // Entrenamiento state
  const [entrenamiento, setEntrenamiento] = useState<
    Record<'pre' | 'intra' | 'post', MealSection>
  >(
    () =>
      initialData?.entrenamiento ?? {
        pre: emptyMeal(),
        intra: emptyMeal(),
        post: emptyMeal(),
      }
  )

  // Real-time macro totals (active tab of each regular meal)
  const totals = useMemo(() => {
    let kcal = 0,
      prot = 0,
      carb = 0,
      gras = 0
    Object.values(comidas).forEach((section) => {
      const op = section.opciones[section.activeTab]
      if (!op) return
      op.items.forEach((item) => {
        const g = parseFloat(item.cantidad_gramos) || 0
        kcal += (item.calorias_100g * g) / 100
        prot += (item.proteinas_100g * g) / 100
        carb += (item.carbohidratos_100g * g) / 100
        gras += (item.grasas_100g * g) / 100
      })
    })
    return { kcal, prot, carb, gras }
  }, [comidas])

  // ── Comidas operations ─────────────────────────────────────────────────────

  function comidasAddOpcion(key: string) {
    setComidas((prev) => ({
      ...prev,
      [key]: {
        opciones: [...prev[key].opciones, emptyOpcion()],
        activeTab: prev[key].opciones.length,
      },
    }))
  }

  function comidasSetTab(key: string, idx: number) {
    setComidas((prev) => ({ ...prev, [key]: { ...prev[key], activeTab: idx } }))
  }

  function comidasAddItem(key: string, opcionIdx: number) {
    setComidas((prev) => {
      const opciones = [...prev[key].opciones]
      opciones[opcionIdx] = {
        ...opciones[opcionIdx],
        items: [...opciones[opcionIdx].items, emptyItem()],
      }
      return { ...prev, [key]: { ...prev[key], opciones } }
    })
  }

  function comidasAddLibreItem(key: string, opcionIdx: number) {
    setComidas((prev) => {
      const opciones = [...prev[key].opciones]
      opciones[opcionIdx] = {
        ...opciones[opcionIdx],
        items: [...opciones[opcionIdx].items, emptyLibreItem()],
      }
      return { ...prev, [key]: { ...prev[key], opciones } }
    })
  }

  function comidasUpdateItem(
    key: string,
    opcionIdx: number,
    itemId: string,
    updates: Partial<FoodItem>
  ) {
    setComidas((prev) => {
      const opciones = [...prev[key].opciones]
      const opcion = { ...opciones[opcionIdx] }
      opcion.items = opcion.items.map((i) => (i._id === itemId ? { ...i, ...updates } : i))
      opciones[opcionIdx] = opcion
      return { ...prev, [key]: { ...prev[key], opciones } }
    })
  }

  function comidasRemoveItem(key: string, opcionIdx: number, itemId: string) {
    setComidas((prev) => {
      const opciones = [...prev[key].opciones]
      const opcion = { ...opciones[opcionIdx] }
      opcion.items = opcion.items.filter((i) => i._id !== itemId)
      if (opcion.items.length === 0) opcion.items = [emptyItem()]
      opciones[opcionIdx] = opcion
      return { ...prev, [key]: { ...prev[key], opciones } }
    })
  }

  // ── Entrenamiento operations ───────────────────────────────────────────────

  function entrAddOpcion(fase: 'pre' | 'intra' | 'post') {
    setEntrenamiento((prev) => ({
      ...prev,
      [fase]: {
        opciones: [...prev[fase].opciones, emptyOpcion()],
        activeTab: prev[fase].opciones.length,
      },
    }))
  }

  function entrSetTab(fase: 'pre' | 'intra' | 'post', idx: number) {
    setEntrenamiento((prev) => ({ ...prev, [fase]: { ...prev[fase], activeTab: idx } }))
  }

  function entrAddItem(fase: 'pre' | 'intra' | 'post', opcionIdx: number) {
    setEntrenamiento((prev) => {
      const opciones = [...prev[fase].opciones]
      opciones[opcionIdx] = {
        ...opciones[opcionIdx],
        items: [...opciones[opcionIdx].items, emptyItem()],
      }
      return { ...prev, [fase]: { ...prev[fase], opciones } }
    })
  }

  function entrAddLibreItem(fase: 'pre' | 'intra' | 'post', opcionIdx: number) {
    setEntrenamiento((prev) => {
      const opciones = [...prev[fase].opciones]
      opciones[opcionIdx] = {
        ...opciones[opcionIdx],
        items: [...opciones[opcionIdx].items, emptyLibreItem()],
      }
      return { ...prev, [fase]: { ...prev[fase], opciones } }
    })
  }

  function entrUpdateItem(
    fase: 'pre' | 'intra' | 'post',
    opcionIdx: number,
    itemId: string,
    updates: Partial<FoodItem>
  ) {
    setEntrenamiento((prev) => {
      const opciones = [...prev[fase].opciones]
      const opcion = { ...opciones[opcionIdx] }
      opcion.items = opcion.items.map((i) => (i._id === itemId ? { ...i, ...updates } : i))
      opciones[opcionIdx] = opcion
      return { ...prev, [fase]: { ...prev[fase], opciones } }
    })
  }

  function entrRemoveItem(fase: 'pre' | 'intra' | 'post', opcionIdx: number, itemId: string) {
    setEntrenamiento((prev) => {
      const opciones = [...prev[fase].opciones]
      const opcion = { ...opciones[opcionIdx] }
      opcion.items = opcion.items.filter((i) => i._id !== itemId)
      if (opcion.items.length === 0) opcion.items = [emptyItem()]
      opciones[opcionIdx] = opcion
      return { ...prev, [fase]: { ...prev[fase], opciones } }
    })
  }

  // ── Import ─────────────────────────────────────────────────────────────────

  function applyImport(data: ImportedPlanData) {
    setNombre(data.nombre)
    setGoalKcal(data.objetivo_calorias?.toString() ?? '')
    setGoalProt(data.objetivo_proteinas_g?.toString() ?? '')
    setGoalCarb(data.objetivo_carbohidratos_g?.toString() ?? '')
    setGoalGras(data.objetivo_grasas_g?.toString() ?? '')
    const considParsed = (() => {
      if (!data.consideraciones?.trim()) return emptyConsid()
      try {
        const p = JSON.parse(data.consideraciones)
        if (typeof p === 'object' && p !== null && !Array.isArray(p)) return { ...emptyConsid(), ...p }
      } catch {}
      return { ...emptyConsid(), otras: data.consideraciones }
    })()
    setConsid(considParsed)
    setComidas(data.comidas as Record<string, MealSection>)
    setEntrenamiento(data.entrenamiento as Record<'pre' | 'intra' | 'post', MealSection>)
    setError(null)
  }

  // ── Save ───────────────────────────────────────────────────────────────────

  function handleSave() {
    if (!nombre.trim()) {
      setError('El nombre del plan es requerido.')
      return
    }
    setError(null)

    const opciones: OpcionInput[] = []

    function buildItems(opItems: FoodItem[]) {
      return opItems
        .filter(
          (i) =>
            (i.isLibre && i.nombre_alimento.trim() !== '') ||
            (!i.isLibre && i.alimento_id && parseFloat(i.cantidad_gramos) > 0)
        )
        .map((item, itemIdx) => {
          if (item.isLibre) {
            return {
              alimento_id: null,
              nombre_alimento: item.nombre_alimento.trim(),
              cantidad_gramos: 0,
              equivalencia_texto: '',
              calorias: 0,
              proteinas: 0,
              carbohidratos: 0,
              grasas: 0,
              orden: itemIdx,
            }
          }
          const g = parseFloat(item.cantidad_gramos)
          return {
            alimento_id: item.alimento_id,
            nombre_alimento: item.nombre_alimento,
            cantidad_gramos: g,
            equivalencia_texto: item.equivalencia_texto,
            calorias: +((item.calorias_100g * g) / 100).toFixed(2),
            proteinas: +((item.proteinas_100g * g) / 100).toFixed(2),
            carbohidratos: +((item.carbohidratos_100g * g) / 100).toFixed(2),
            grasas: +((item.grasas_100g * g) / 100).toFixed(2),
            orden: itemIdx,
          }
        })
    }

    COMIDAS_REGULARES.forEach(({ nombre: nc, orden }) => {
      comidas[nc].opciones.forEach((op, idx) => {
        const items = buildItems(op.items)
        if (items.length === 0) return
        opciones.push({ nombre_comida: nc, orden, numero_opcion: idx + 1, tipo: 'regular', items })
      })
    })

    FASES_ENTRENAMIENTO.forEach(({ key }) => {
      entrenamiento[key].opciones.forEach((op, idx) => {
        const items = buildItems(op.items)
        if (items.length === 0) return
        opciones.push({
          nombre_comida: 'Merienda Entrenamiento',
          orden: 5,
          numero_opcion: idx + 1,
          tipo: 'entrenamiento',
          fase_entrenamiento: key,
          items,
        })
      })
    })

    const planInput = {
      paciente_id: pacienteId,
      nombre: nombre.trim(),
      objetivo_calorias: parseInt(goalKcal) || null,
      objetivo_proteinas_g: parseInt(goalProt) || null,
      objetivo_carbohidratos_g: parseInt(goalCarb) || null,
      objetivo_grasas_g: parseInt(goalGras) || null,
      consideraciones: (() => {
        const f = Object.fromEntries(Object.entries(consid).filter(([, v]) => (v as string).trim() !== ''))
        return Object.keys(f).length > 0 ? JSON.stringify(f) : ''
      })(),
      opciones,
    }

    startTransition(async () => {
      if (editMode && initialData?.planId) {
        const result = await editarPlan(initialData.planId, planInput)
        if (result?.error) setError(result.error)
      } else {
        const result = await guardarPlan(planInput)
        if (result.error) {
          setError(result.error)
        } else {
          router.push(`/dashboard/pacientes/${pacienteId}`)
        }
      }
    })
  }

  const gKcal = parseInt(goalKcal) || 0
  const gProt = parseInt(goalProt) || 0
  const gCarb = parseInt(goalCarb) || 0
  const gGras = parseInt(goalGras) || 0

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-5">
      {showImportModal && (
        <ImportarPlanModal
          onClose={() => setShowImportModal(false)}
          onImport={applyImport}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={
              editMode
                ? `/dashboard/pacientes/${pacienteId}/planes/${initialData!.planId}`
                : `/dashboard/pacientes/${pacienteId}`
            }
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
            aria-label="Volver"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <h1 className="text-[22px] font-bold text-gray-900">
              {editMode ? 'Editar plan nutricional' : 'Nuevo plan nutricional'}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {pacienteNombre}
              {pacienteObjetivo ? ` · ${pacienteObjetivo}` : ''}
            </p>
          </div>
        </div>
        {!editMode && (
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5 text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span className="hidden sm:inline">Importar plan existente</span>
            <span className="sm:hidden">Importar</span>
          </button>
        )}
      </div>

      {/* Plan metadata */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
          Datos del plan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Nombre del plan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Plan Definición – Mayo 2026"
              className={inputCls}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Objetivo calórico (kcal)
            </label>
            <input
              type="number"
              value={goalKcal}
              onChange={(e) => setGoalKcal(e.target.value)}
              min="0"
              placeholder="Ej: 2000"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Proteínas objetivo (g)
            </label>
            <input
              type="number"
              value={goalProt}
              onChange={(e) => setGoalProt(e.target.value)}
              min="0"
              placeholder="Ej: 150"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Carbohidratos objetivo (g)
            </label>
            <input
              type="number"
              value={goalCarb}
              onChange={(e) => setGoalCarb(e.target.value)}
              min="0"
              placeholder="Ej: 220"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Grasas objetivo (g)
            </label>
            <input
              type="number"
              value={goalGras}
              onChange={(e) => setGoalGras(e.target.value)}
              min="0"
              placeholder="Ej: 65"
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* Macro progress bars — sticky */}
      {(gKcal > 0 || gProt > 0 || gCarb > 0 || gGras > 0 || totals.kcal > 0) && (
        <div className="sticky top-14 z-40 bg-white border-b border-gray-200 shadow-md -mx-4 sm:-mx-8 px-4 sm:px-8 py-3 sm:py-4">
          <h2 className="hidden sm:block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Progreso de macros (opciones activas)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            <MacroBar
              label="Calorías"
              unit=" kcal"
              current={totals.kcal}
              goal={gKcal}
              color="#E67E22"
              colorOver="#AF600A"
            />
            <MacroBar
              label="Proteínas"
              unit="g"
              current={totals.prot}
              goal={gProt}
              color="#2980B9"
              colorOver="#1A5276"
            />
            <MacroBar
              label="Carbohidratos"
              unit="g"
              current={totals.carb}
              goal={gCarb}
              color="#27AE60"
              colorOver="#1D8348"
            />
            <MacroBar
              label="Grasas"
              unit="g"
              current={totals.gras}
              goal={gGras}
              color="#8E44AD"
              colorOver="#6C3483"
            />
          </div>
        </div>
      )}

      {/* Regular meals */}
      {COMIDAS_REGULARES.map(({ nombre: nc }) => (
        <MealSectionCard
          key={nc}
          title={nc}
          section={comidas[nc]}
          onSetActiveTab={(idx) => comidasSetTab(nc, idx)}
          onAddOpcion={() => comidasAddOpcion(nc)}
          onAddItem={(opcionIdx) => comidasAddItem(nc, opcionIdx)}
          onAddLibreItem={(opcionIdx) => comidasAddLibreItem(nc, opcionIdx)}
          onUpdateItem={(opcionIdx, itemId, updates) =>
            comidasUpdateItem(nc, opcionIdx, itemId, updates)
          }
          onRemoveItem={(opcionIdx, itemId) => comidasRemoveItem(nc, opcionIdx, itemId)}
        />
      ))}

      {/* Entrenamiento */}
      <EntrenamientoSection
        fases={entrenamiento}
        onSetActiveTab={entrSetTab}
        onAddOpcion={entrAddOpcion}
        onAddItem={entrAddItem}
        onAddLibreItem={entrAddLibreItem}
        onUpdateItem={entrUpdateItem}
        onRemoveItem={entrRemoveItem}
      />

      {/* Consideraciones */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
          Consideraciones generales
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {CONSIDER_SECTIONS.map(({ key, label, placeholder }) => (
            <div key={key} className={key === 'otras' ? 'sm:col-span-2' : ''}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
              <textarea
                value={consid[key]}
                onChange={(e) => setConsid((prev) => ({ ...prev, [key]: e.target.value }))}
                rows={3}
                placeholder={placeholder}
                className={`${inputCls} resize-none`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1 pb-8">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="bg-primary hover:bg-primary-dark disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition-colors shadow-btn-coral"
        >
          {isPending ? 'Guardando...' : editMode ? 'Guardar cambios' : 'Guardar plan'}
        </button>
        <button
          type="button"
          disabled
          title="Próximamente"
          className="flex items-center gap-1.5 bg-white border border-gray-200 text-gray-400 text-sm font-medium px-4 py-2.5 rounded-lg cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
            />
          </svg>
          Vista previa PDF
        </button>
        <Link
          href={editMode ? `/dashboard/pacientes/${pacienteId}/planes/${initialData!.planId}` : `/dashboard/pacientes/${pacienteId}`}
          className="text-sm text-gray-500 hover:text-gray-700 transition-colors px-3 py-2.5"
        >
          Cancelar
        </Link>
      </div>
    </main>
  )
}
