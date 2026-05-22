'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'

// ─── Types ────────────────────────────────────────────────────────────────────

type PlanResumen = {
  id: string
  nombre: string
  estado: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  consideraciones: string | null
  creado_en: string
  paciente_id: string
  paciente_nombre: string
  matchType: 'plan' | 'paciente' | 'ambos'
}

type OpcionRaw = {
  id: string
  plan_id: string
  nombre_comida: string
  orden: number
  numero_opcion: number
  tipo: string
  fase_entrenamiento: string | null
}

type ItemRaw = {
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

export type ImportedFoodItem = {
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

export type ImportedOpcion = {
  _id: string
  items: ImportedFoodItem[]
}

export type ImportedMealSection = {
  opciones: ImportedOpcion[]
  activeTab: number
}

export type ImportedPlanData = {
  nombre: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  consideraciones: string
  comidas: Record<string, ImportedMealSection>
  entrenamiento: Record<'pre' | 'intra' | 'post', ImportedMealSection>
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2)

const COMIDAS_REGULARES = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena']

function formatFecha(iso: string) {
  return new Date(iso.includes('T') ? iso : iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function dbItemToFoodItem(item: ItemRaw): ImportedFoodItem {
  const g = item.cantidad_gramos
  const isLibre = item.alimento_id === null
  const safe = (n: number | null, denom: number) =>
    !isLibre && denom > 0 ? +((n ?? 0) * 100 / denom).toFixed(2) : 0
  return {
    _id: uid(),
    alimento_id: item.alimento_id,
    nombre_alimento: item.nombre_alimento,
    cantidad_gramos: String(g),
    equivalencia_texto: item.equivalencia_texto ?? '',
    calorias_100g: safe(item.calorias, g),
    proteinas_100g: safe(item.proteinas, g),
    carbohidratos_100g: safe(item.carbohidratos, g),
    grasas_100g: safe(item.grasas, g),
    isLibre,
  }
}

function buildImportData(
  plan: PlanResumen,
  opciones: OpcionRaw[],
  items: ItemRaw[]
): ImportedPlanData {
  const itemsByOpcion: Record<string, ItemRaw[]> = {}
  for (const item of items) {
    if (!itemsByOpcion[item.opcion_id]) itemsByOpcion[item.opcion_id] = []
    itemsByOpcion[item.opcion_id].push(item)
  }

  function buildMeal(ops: OpcionRaw[]): ImportedMealSection {
    if (ops.length === 0) {
      return { opciones: [{ _id: uid(), items: [] }], activeTab: 0 }
    }
    return {
      opciones: ops
        .sort((a, b) => a.numero_opcion - b.numero_opcion)
        .map((op) => ({
          _id: uid(),
          items: (itemsByOpcion[op.id] ?? [])
            .sort((a, b) => a.orden - b.orden)
            .map(dbItemToFoodItem),
        })),
      activeTab: 0,
    }
  }

  const comidas: Record<string, ImportedMealSection> = {}
  for (const nombre of COMIDAS_REGULARES) {
    const ops = opciones.filter((o) => o.nombre_comida === nombre && o.tipo === 'regular')
    comidas[nombre] = buildMeal(ops)
  }

  const entrenamiento: Record<'pre' | 'intra' | 'post', ImportedMealSection> = {
    pre:   buildMeal(opciones.filter((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'pre')),
    intra: buildMeal(opciones.filter((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'intra')),
    post:  buildMeal(opciones.filter((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'post')),
  }

  // Deep-copy consideraciones to avoid shared references
  let consideraciones = ''
  if (plan.consideraciones) {
    try {
      const parsed = JSON.parse(plan.consideraciones)
      consideraciones = JSON.stringify(parsed)
    } catch {
      consideraciones = plan.consideraciones
    }
  }

  return {
    nombre: `${plan.nombre} - Copia`,
    objetivo_calorias: plan.objetivo_calorias,
    objetivo_proteinas_g: plan.objetivo_proteinas_g,
    objetivo_carbohidratos_g: plan.objetivo_carbohidratos_g,
    objetivo_grasas_g: plan.objetivo_grasas_g,
    consideraciones,
    comidas,
    entrenamiento,
  }
}

// ─── PlanPreviewCard ──────────────────────────────────────────────────────────

function PlanPreviewCard({ plan, opciones }: { plan: PlanResumen; opciones: OpcionRaw[] }) {
  const comidas = COMIDAS_REGULARES.map((nombre) => {
    const ops = opciones.filter((o) => o.nombre_comida === nombre && o.tipo === 'regular')
    return ops.length > 0 ? { nombre, numOpciones: ops.length } : null
  }).filter(Boolean) as { nombre: string; numOpciones: number }[]

  const hasEntr = opciones.some((o) => o.tipo === 'entrenamiento')

  let hasConsid = false
  if (plan.consideraciones) {
    try {
      const p = JSON.parse(plan.consideraciones)
      hasConsid = typeof p === 'object' && Object.values(p).some((v) => String(v).trim())
    } catch {
      hasConsid = plan.consideraciones.trim().length > 0
    }
  }

  return (
    <div className="space-y-4">
      {/* Macros */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        {plan.objetivo_calorias && (
          <span className="font-semibold text-gray-700">{plan.objetivo_calorias} kcal</span>
        )}
        {plan.objetivo_proteinas_g && <span>{plan.objetivo_proteinas_g}g prot.</span>}
        {plan.objetivo_carbohidratos_g && <span>{plan.objetivo_carbohidratos_g}g carb.</span>}
        {plan.objetivo_grasas_g && <span>{plan.objetivo_grasas_g}g grasas</span>}
      </div>

      {/* Comidas */}
      {comidas.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Comidas</p>
          {comidas.map(({ nombre, numOpciones }) => (
            <div key={nombre} className="flex items-center justify-between text-sm py-0.5">
              <span className="text-gray-700">{nombre}</span>
              {numOpciones > 1 && (
                <span className="text-xs text-gray-400 tabular-nums">{numOpciones} opciones</span>
              )}
            </div>
          ))}
          {hasEntr && (
            <p className="text-sm text-gray-500 italic pt-0.5">+ Merienda entrenamiento</p>
          )}
        </div>
      )}

      {/* Indicadores de contenido adicional */}
      <div className="flex flex-wrap gap-2 pt-1">
        {hasConsid && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#2E7D32]">
            Incluye consideraciones
          </span>
        )}
      </div>
    </div>
  )
}

// ─── ImportarPlanModal ────────────────────────────────────────────────────────

export default function ImportarPlanModal({
  onClose,
  onImport,
}: {
  onClose: () => void
  onImport: (data: ImportedPlanData) => void
}) {
  const supabase = useMemo(() => createClient(), [])
  const [query, setQuery] = useState('')
  const [planes, setPlanes] = useState<PlanResumen[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<PlanResumen | null>(null)
  const [previewOpciones, setPreviewOpciones] = useState<OpcionRaw[]>([])
  const [previewItems, setPreviewItems] = useState<ItemRaw[]>([])
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [noResults, setNoResults] = useState(false)

  // Close on Escape
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // Search: plan name + patient name simultaneously
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setPlanes([])
      setNoResults(false)
      setSearching(false)
      return
    }
    setSearching(true)

    const timer = setTimeout(async () => {
      const pat = `%${q}%`

      // Run both searches in parallel
      const [planNameResult, pacienteResult] = await Promise.all([
        // A: plans whose nombre matches
        supabase
          .from('planes_nutricionales')
          .select(
            'id, nombre, estado, objetivo_calorias, objetivo_proteinas_g, objetivo_carbohidratos_g, objetivo_grasas_g, consideraciones, creado_en, paciente_id'
          )
          .ilike('nombre', pat)
          .order('creado_en', { ascending: false })
          .limit(30),

        // B: patients whose nombre matches
        supabase
          .from('pacientes')
          .select('id, nombre')
          .ilike('nombre', pat)
          .limit(15),
      ])

      // Collect patient IDs that matched by patient name
      const pacienteMatchIds = new Set<string>(
        (pacienteResult.data ?? []).map((p: { id: string }) => p.id)
      )
      const pacienteNameMap: Record<string, string> = {}
      for (const p of pacienteResult.data ?? []) {
        pacienteNameMap[(p as { id: string; nombre: string }).id] = (p as { id: string; nombre: string }).nombre
      }

      // Fetch plans for patient-name matches (if any)
      let plansByPatient: typeof planNameResult.data = []
      if (pacienteMatchIds.size > 0) {
        const { data } = await supabase
          .from('planes_nutricionales')
          .select(
            'id, nombre, estado, objetivo_calorias, objetivo_proteinas_g, objetivo_carbohidratos_g, objetivo_grasas_g, consideraciones, creado_en, paciente_id'
          )
          .in('paciente_id', [...pacienteMatchIds])
          .order('creado_en', { ascending: false })
          .limit(50)
        plansByPatient = data ?? []
      }

      // Collect all unique plan IDs that matched by plan name
      const planNameMatchIds = new Set<string>(
        (planNameResult.data ?? []).map((p: { id: string }) => p.id)
      )

      // Gather all unique paciente IDs we need names for
      const allPacienteIds = new Set<string>([
        ...(planNameResult.data ?? []).map((p: { paciente_id: string }) => p.paciente_id),
        ...pacienteMatchIds,
      ])

      // Fetch patient names for plan-name matches that aren't already in pacienteNameMap
      const missingIds = [...allPacienteIds].filter((id) => !pacienteNameMap[id])
      if (missingIds.length > 0) {
        const { data: missing } = await supabase
          .from('pacientes')
          .select('id, nombre')
          .in('id', missingIds)
        for (const p of missing ?? []) {
          pacienteNameMap[(p as { id: string; nombre: string }).id] = (p as { id: string; nombre: string }).nombre
        }
      }

      // Merge: deduplicate by plan id, annotate matchType
      const merged = new Map<string, PlanResumen>()

      const addPlan = (raw: { id: string; nombre: string; estado: string; objetivo_calorias: number | null; objetivo_proteinas_g: number | null; objetivo_carbohidratos_g: number | null; objetivo_grasas_g: number | null; consideraciones: string | null; creado_en: string; paciente_id: string }, type: 'plan' | 'paciente') => {
        const existing = merged.get(raw.id)
        const matchType: PlanResumen['matchType'] =
          existing ? 'ambos' : type
        merged.set(raw.id, {
          ...raw,
          paciente_nombre: pacienteNameMap[raw.paciente_id] ?? raw.paciente_id,
          matchType: existing ? 'ambos' : matchType,
        })
      }

      for (const p of planNameResult.data ?? []) addPlan(p, 'plan')
      for (const p of plansByPatient ?? []) {
        if (!planNameMatchIds.has((p as { id: string }).id)) {
          addPlan(p as Parameters<typeof addPlan>[0], 'paciente')
        } else {
          // Already added as 'plan', upgrade to 'ambos'
          const existing = merged.get((p as { id: string }).id)
          if (existing) existing.matchType = 'ambos'
        }
      }

      const result = [...merged.values()]
      setPlanes(result)
      setNoResults(result.length === 0)
      setSearching(false)
    }, 350)

    return () => clearTimeout(timer)
  }, [query, supabase])

  async function handleSelectPlan(plan: PlanResumen) {
    setSelectedPlan(plan)
    setLoadingPreview(true)

    const { data: opcionesData } = await supabase
      .from('opciones_comida')
      .select('id, plan_id, nombre_comida, orden, numero_opcion, tipo, fase_entrenamiento')
      .eq('plan_id', plan.id)
      .order('orden')
      .order('numero_opcion')

    const opciones: OpcionRaw[] = opcionesData ?? []
    const opcionIds = opciones.map((o) => o.id)

    let items: ItemRaw[] = []
    if (opcionIds.length > 0) {
      const { data: itemsData } = await supabase
        .from('items_plan')
        .select('*')
        .in('opcion_id', opcionIds)
        .order('orden')
      items = itemsData ?? []
    }

    setPreviewOpciones(opciones)
    setPreviewItems(items)
    setLoadingPreview(false)
  }

  function handleConfirm() {
    if (!selectedPlan) return
    const data = buildImportData(selectedPlan, previewOpciones, previewItems)
    onImport(data)
    onClose()
  }

  // Group planes by patient
  const grouped = useMemo(() => {
    const map: Record<string, { nombre: string; planes: PlanResumen[] }> = {}
    for (const p of planes) {
      if (!map[p.paciente_id]) map[p.paciente_id] = { nombre: p.paciente_nombre, planes: [] }
      map[p.paciente_id].planes.push(p)
    }
    return Object.values(map)
  }, [planes])

  const matchBadge = (type: PlanResumen['matchType']) => {
    if (type === 'ambos') return null
    return (
      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-400 shrink-0">
        {type === 'plan' ? 'nombre plan' : 'paciente'}
      </span>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" onClick={onClose} />

      {/* Fixed-size modal — never resizes */}
      <div
        className="relative bg-white rounded-2xl shadow-modal flex flex-col overflow-hidden"
        style={{ width: 'min(90vw, 860px)', height: '85vh' }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 flex items-start justify-between shrink-0"
          style={{ background: 'linear-gradient(135deg, #1A1A1A 0%, #2C2C2C 100%)' }}
        >
          <div>
            <h2 className="text-base font-semibold text-white">Importar plan existente</h2>
            <p className="text-xs mt-0.5" style={{ color: '#9CA3AF' }}>
              Buscá por nombre de paciente o nombre de plan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white transition-colors mt-0.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Two-panel body — always same height */}
        <div className="flex flex-1 min-h-0">

          {/* ── Left panel: search + results (40%) ── */}
          <div className="flex flex-col border-r border-gray-100" style={{ width: '40%' }}>
            {/* Search input */}
            <div className="px-4 py-3 border-b border-gray-100 shrink-0">
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Paciente o nombre del plan..."
                  autoFocus
                  className="w-full pl-9 pr-8 py-2 text-sm border-[1.5px] border-gray-200 rounded-lg focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
                />
                {searching && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-3.5 h-3.5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
            </div>

            {/* Results list */}
            <div className="flex-1 overflow-y-auto">
              {query.trim().length < 2 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-6">
                  <svg className="w-7 h-7 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <p className="text-xs text-gray-400">Escribí al menos 2 caracteres</p>
                </div>
              ) : noResults && !searching ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-6">
                  <p className="text-sm text-gray-400">Sin resultados para &ldquo;{query}&rdquo;</p>
                </div>
              ) : (
                <div>
                  {grouped.map(({ nombre, planes: ps }) => (
                    <div key={nombre}>
                      <div className="px-4 py-1.5 bg-gray-50 border-b border-gray-100 sticky top-0">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide truncate">
                          {nombre}
                        </p>
                      </div>
                      {ps.map((plan) => (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => handleSelectPlan(plan)}
                          className={`w-full text-left px-4 py-3 border-b border-gray-50 transition-colors ${
                            selectedPlan?.id === plan.id
                              ? 'bg-[#E8F5E9] border-l-2 border-l-[#27AE60]'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5 mb-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-snug truncate">
                              {plan.nombre}
                            </p>
                            {matchBadge(plan.matchType)}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-400">
                            <span
                              className="font-medium"
                              style={
                                plan.estado === 'activo'
                                  ? { color: '#2E7D32' }
                                  : { color: '#6C757D' }
                              }
                            >
                              {plan.estado}
                            </span>
                            {plan.objetivo_calorias && (
                              <span>{plan.objetivo_calorias} kcal</span>
                            )}
                            <span>{formatFecha(plan.creado_en)}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Right panel: preview (60%) ── */}
          <div className="flex flex-col min-h-0" style={{ width: '60%' }}>
            {!selectedPlan ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-8">
                <svg className="w-10 h-10 text-gray-200 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-sm text-gray-400">Seleccioná un plan para ver el preview</p>
                <p className="text-xs text-gray-300 mt-1">Los datos se cargan al hacer clic</p>
              </div>
            ) : (
              <>
                {/* Preview header */}
                <div className="px-5 py-3.5 border-b border-gray-100 shrink-0">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 mb-0.5">{selectedPlan.paciente_nombre}</p>
                      <h3 className="text-sm font-semibold text-gray-900 leading-snug truncate">
                        {selectedPlan.nombre}
                      </h3>
                    </div>
                    <span
                      className="text-xs font-medium px-2 py-0.5 rounded-full shrink-0 mt-0.5"
                      style={
                        selectedPlan.estado === 'activo'
                          ? { backgroundColor: '#E8F5E9', color: '#2E7D32' }
                          : { backgroundColor: '#F8F9FA', color: '#6C757D' }
                      }
                    >
                      {selectedPlan.estado}
                    </span>
                  </div>
                </div>

                {/* Preview body */}
                <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0">
                  {loadingPreview ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="w-5 h-5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : (
                    <>
                      <PlanPreviewCard plan={selectedPlan} opciones={previewOpciones} />
                      <p className="text-xs text-gray-400 mt-5 p-3 bg-gray-50 rounded-lg leading-relaxed">
                        Se copiará como{' '}
                        <span className="font-medium text-gray-600">
                          &ldquo;{selectedPlan.nombre} - Copia&rdquo;
                        </span>{' '}
                        con todos sus alimentos y consideraciones. Podés modificar cualquier detalle antes de guardar.
                      </p>
                    </>
                  )}
                </div>

                {/* Confirm button */}
                <div className="px-5 py-4 border-t border-gray-100 shrink-0">
                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={loadingPreview}
                    className="w-full flex items-center justify-center gap-2 bg-gray-900 hover:bg-black disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Usar este plan como base
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
