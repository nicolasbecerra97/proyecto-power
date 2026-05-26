import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import BadgeEstado from '@/components/BadgeEstado'
import Greeting from './_components/Greeting'
import { calcSemaforo, calcPctPorBajar, calcBadgeLabel, SEMAFORO_STYLES } from '@/lib/semaforo'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeDate(fecha: string): string {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(fecha + 'T00:00:00')
  const diff = Math.round((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  if (diff <= 6) return `Hace ${diff} días`
  if (diff <= 13) return 'Hace 1 semana'
  return `Hace ${Math.round(diff / 7)} semanas`
}

const alertStyles = {
  warning: { border: 'border-orange-300', bg: 'bg-[#FFF3E0]', dot: '#E65100' },
  error:   { border: 'border-[#D94F3D]',  bg: 'bg-[#FDECEA]', dot: '#D94F3D' },
  info:    { border: 'border-gray-200',   bg: 'bg-gray-50',   dot: '#ADB5BD' },
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const today = new Date()
  const d7  = new Date(today); d7.setDate(today.getDate() - 7)
  const d30 = new Date(today); d30.setDate(today.getDate() - 30)
  const d90 = new Date(today); d90.setDate(today.getDate() + 90)
  const sevenDaysAgo  = d7.toISOString().split('T')[0]
  const thirtyDaysAgo = d30.toISOString().split('T')[0]
  const todayISO      = today.toISOString().split('T')[0]
  const cutoff90      = d90.toISOString().split('T')[0]

  // ── Batch 1: independent base queries ───────────────────────────────────────
  const [
    { count: totalActivos },
    { data: activePacientes },
    { data: recentPacientes },
    { data: competenciasRaw },
  ] = await Promise.all([
    supabase
      .from('pacientes')
      .select('*', { count: 'exact', head: true })
      .eq('estado', 'activo'),
    supabase
      .from('pacientes')
      .select('id, nombre, estado, creado_en')
      .eq('estado', 'activo'),
    supabase
      .from('pacientes')
      .select('id, nombre, estado, creado_en')
      .order('actualizado_en', { ascending: false })
      .limit(5),
    supabase
      .from('competencias')
      .select('id, torneo, fecha_pesaje, categoria_peso, paciente_id')
      .eq('estado', 'activa')
      .eq('activo', true)
      .gte('fecha_pesaje', todayISO)
      .lte('fecha_pesaje', cutoff90)
      .order('fecha_pesaje', { ascending: true }),
  ])

  const activeIds = (activePacientes ?? []).map((p) => p.id)
  const recentIds = (recentPacientes ?? []).map((p) => p.id)
  const allIds    = [...new Set([...activeIds, ...recentIds])]

  // ── Batch 2: dependent on IDs from batch 1 ──────────────────────────────────
  const [reg30dResult, planesResult, allRegResult] = await Promise.all([
    activeIds.length > 0
      ? supabase
          .from('registros_peso')
          .select('paciente_id, fecha')
          .in('paciente_id', activeIds)
          .eq('activo', true)
          .gte('fecha', thirtyDaysAgo)
      : { data: null },
    activeIds.length > 0
      ? supabase
          .from('planes_nutricionales')
          .select('paciente_id')
          .in('paciente_id', activeIds)
          .eq('estado', 'activo')
      : { data: null },
    allIds.length > 0
      ? supabase
          .from('registros_peso')
          .select('paciente_id, fecha, peso_kg')
          .in('paciente_id', allIds)
          .eq('activo', true)
          .order('fecha', { ascending: false })
      : { data: null },
  ])

  const reg30d  = (reg30dResult.data  ?? []) as Array<{ paciente_id: string; fecha: string }>
  const planes  = (planesResult.data  ?? []) as Array<{ paciente_id: string }>
  const allReg  = (allRegResult.data  ?? []) as Array<{ paciente_id: string; fecha: string; peso_kg: number }>

  // ── Adherencia ──────────────────────────────────────────────────────────────
  const reg7d = reg30d.filter((r) => r.fecha >= sevenDaysAgo)
  const count7d: Record<string, number> = {}
  for (const r of reg7d) count7d[r.paciente_id] = (count7d[r.paciente_id] ?? 0) + 1
  const alDiaCount   = Object.values(count7d).filter((c) => c >= 2).length
  const totalAct     = totalActivos ?? 0
  const adherenciaPct = totalAct > 0 ? Math.round((alDiaCount / totalAct) * 100) : 0

  // ── Alerts data ──────────────────────────────────────────────────────────────
  const conReg7d      = new Set(reg7d.map((r) => r.paciente_id))
  const sinRegistrar  = (activePacientes ?? []).filter((p) => !conReg7d.has(p.id))
  const conPlan       = new Set(planes.map((p) => p.paciente_id))
  const sinPlanActivo = (activePacientes ?? []).filter((p) => !conPlan.has(p.id))

  // ── Recent patients list ─────────────────────────────────────────────────────
  const lastRegMap: Record<string, { fecha: string; peso_kg: number }> = {}
  const seen = new Set<string>()
  for (const r of allReg) {
    if (!seen.has(r.paciente_id)) {
      lastRegMap[r.paciente_id] = { fecha: r.fecha, peso_kg: r.peso_kg }
      seen.add(r.paciente_id)
    }
  }

  const recentList = (recentPacientes ?? []).map((p) => {
    const lastReg = lastRegMap[p.id] ?? null
    const enSemana = (count7d[p.id] ?? 0) >= 1

    let status: string
    if (p.estado === 'inactivo') status = 'Inactivo'
    else if (enSemana)           status = 'Al día'
    else                         status = 'Sin registrar'

    return {
      id: p.id,
      nombre: p.nombre,
      status,
      lastSeen: lastReg ? `Último peso: ${relativeDate(lastReg.fecha).toLowerCase()}` : null,
      lastPeso: lastReg?.peso_kg ?? null,
    }
  })

  // ── Competidores panel ───────────────────────────────────────────────────────
  type CompRaw = { id: string; torneo: string; fecha_pesaje: string; categoria_peso: number; paciente_id: string }
  const compList = (competenciasRaw ?? []) as CompRaw[]

  type CompetidorRow = {
    pacienteId: string
    nombre: string
    torneo: string
    fecha_pesaje: string
    categoria_peso: number
    pesoActual: number | null
    semaforo: ReturnType<typeof calcSemaforo> | null
    pct: number | null
    kg: number | null
    diasRestantes: number
  }

  let competidoresPanel: CompetidorRow[] = []
  if (compList.length > 0) {
    const compPacIds = [...new Set(compList.map(c => c.paciente_id))]
    const [{ data: compPacientes }, { data: compPesos }] = await Promise.all([
      supabase.from('pacientes').select('id, nombre').in('id', compPacIds).eq('estado', 'activo'),
      supabase.from('registros_peso').select('paciente_id, peso_kg').in('paciente_id', compPacIds).eq('activo', true).order('fecha', { ascending: false }),
    ])
    const pacNombreMap = new Map<string, string>((compPacientes ?? []).map((p: { id: string; nombre: string }) => [p.id, p.nombre]))
    const pesoActualMap = new Map<string, number>()
    for (const r of (compPesos ?? []) as { paciente_id: string; peso_kg: number }[]) {
      if (!pesoActualMap.has(r.paciente_id)) pesoActualMap.set(r.paciente_id, r.peso_kg)
    }
    competidoresPanel = compList
      .filter(c => pacNombreMap.has(c.paciente_id))
      .map(c => {
        const peso = pesoActualMap.get(c.paciente_id) ?? null
        const color = peso !== null ? calcSemaforo(peso, c.categoria_peso) : null
        const pct = peso !== null ? calcPctPorBajar(peso, c.categoria_peso) : null
        const kg = peso !== null ? parseFloat((peso - c.categoria_peso).toFixed(3)) : null
        const diasRestantes = Math.ceil((new Date(c.fecha_pesaje + 'T12:00:00').getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        return { pacienteId: c.paciente_id, nombre: pacNombreMap.get(c.paciente_id)!, torneo: c.torneo, fecha_pesaje: c.fecha_pesaje, categoria_peso: c.categoria_peso, pesoActual: peso, semaforo: color, pct, kg, diasRestantes }
      })
      .sort((a, b) => {
        // Primary: days remaining ascending (most urgent first)
        if (a.diasRestantes !== b.diasRestantes) return a.diasRestantes - b.diasRestantes
        // Secondary: pct descending (furthest from category first)
        return (b.pct ?? -999) - (a.pct ?? -999)
      })
  }

  // ── Alerts list ──────────────────────────────────────────────────────────────
  const alerts: Array<{ type: 'warning' | 'error' | 'info'; message: string; detail: string }> = []
  if (sinRegistrar.length > 0) {
    const names = sinRegistrar.slice(0, 3).map((p) => p.nombre).join(', ')
    const extra = sinRegistrar.length > 3 ? ` y ${sinRegistrar.length - 3} más` : ''
    alerts.push({
      type: 'warning',
      message: `${sinRegistrar.length} paciente${sinRegistrar.length !== 1 ? 's' : ''} sin registrar peso esta semana.`,
      detail: names + extra,
    })
  }
  if (sinPlanActivo.length > 0) {
    const names = sinPlanActivo.slice(0, 3).map((p) => p.nombre).join(', ')
    const extra = sinPlanActivo.length > 3 ? ` y ${sinPlanActivo.length - 3} más` : ''
    alerts.push({
      type: 'error',
      message: `${sinPlanActivo.length} paciente${sinPlanActivo.length !== 1 ? 's' : ''} sin plan activo.`,
      detail: names + extra,
    })
  }
  if (alerts.length === 0) {
    alerts.push({ type: 'info', message: 'Todo en orden. No hay alertas pendientes.', detail: '' })
  }

  // ── User name ────────────────────────────────────────────────────────────────
  const rawName =
    (user.user_metadata?.nombre as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Usuario'
  const userName = rawName.charAt(0).toUpperCase() + rawName.slice(1)

  const todayDisplay = today.toLocaleDateString('es-AR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Greeting */}
      <div>
        <Greeting name={userName} />
        <p className="text-sm text-gray-400 capitalize mt-0.5">{todayDisplay}</p>
      </div>

      {/* Metric cards */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* Pacientes activos */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card" style={{ borderTop: '3px solid #27AE60' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#2E7D32]" style={{ border: '1px solid rgba(46,125,50,0.2)' }}>
                activos
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{totalAct}</p>
            <p className="text-sm text-gray-500 mt-0.5">Pacientes activos</p>
          </div>

          {/* Cobrado este mes — Phase 2 */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card" style={{ borderTop: '3px solid #9CA3AF' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">
                pronto
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-300">—</p>
            <p className="text-sm text-gray-500 mt-0.5">Cobrado este mes</p>
          </div>

          {/* Cobros pendientes — Phase 2 */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card" style={{ borderTop: '3px solid #D94F3D' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">
                pronto
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-300">—</p>
            <p className="text-sm text-gray-500 mt-0.5">Cobros pendientes</p>
          </div>

          {/* Adherencia */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card" style={{ borderTop: '3px solid #1565C0' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  adherenciaPct >= 50 ? 'bg-[#E8F5E9] text-[#2E7D32]' : 'bg-red-50 text-red-600'
                }`}
              >
                {alDiaCount} de {totalAct} al día
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{adherenciaPct}%</p>
            <p className="text-sm text-gray-500 mt-0.5">Adherencia promedio</p>
            <p className="text-xs text-gray-400 mt-1">Pacientes que registraron peso esta semana</p>
          </div>

        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent patients */}
        <section className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-card">
          <div className="px-6 py-4 bg-[#F8F9FA] border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-gray-900">Pacientes recientes</h2>
            <span className="text-xs text-gray-400">{recentList.length} pacientes</span>
          </div>
          {recentList.length === 0 ? (
            <p className="px-6 py-8 text-sm text-gray-300 text-center italic">
              Sin pacientes registrados
            </p>
          ) : (
            <ul className="divide-y divide-gray-50">
              {recentList.map((p) => (
                <li key={p.id} className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                      <span className="text-gray-600 text-sm font-medium">
                        {p.nombre.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    {/* Name + last weight date */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{p.nombre}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {p.lastSeen ?? 'Sin registros'}
                      </p>
                    </div>

                    {/* Right side: badge + peso */}
                    <div className="flex items-center gap-3 shrink-0">
                      <BadgeEstado estado={p.status} />
                      <span className="text-sm font-semibold text-gray-700 w-14 text-right tabular-nums">
                        {p.lastPeso !== null ? `${p.lastPeso} kg` : '—'}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Alerts */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card">
          <div className="px-6 py-4 bg-[#F8F9FA] border-b border-gray-200">
            <h2 className="text-[15px] font-semibold text-gray-900">Alertas del sistema</h2>
          </div>
          <ul className="p-4 space-y-3">
            {alerts.map((a, i) => {
              const s = alertStyles[a.type]
              return (
                <li key={i} className={`rounded-lg border-l-4 ${s.border} ${s.bg} px-4 py-3`}>
                  <p className="text-sm font-medium text-gray-800 flex items-center gap-2">
                    <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.dot }} />
                    {a.message}
                  </p>
                  {a.detail && <p className="text-xs text-gray-500 mt-1 ml-3.5">{a.detail}</p>}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
      {/* Competidores panel */}
      {competidoresPanel.length > 0 && (
        <section className="bg-white rounded-xl border border-gray-200 border-l-4 border-l-[#F57F17] shadow-card overflow-hidden">
          <div className="px-6 py-4 bg-[#F8F9FA] border-b border-gray-200 flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 21h8l-1-4H9l-1 4zm4-18C9.239 3 7 5.239 7 8c0 2.076 1.191 3.875 2.934 4.772L10.5 15h3l.566-2.228C15.809 11.875 17 10.076 17 8c0-2.761-2.239-5-5-5z" />
            </svg>
            <h2 className="text-[15px] font-semibold text-gray-900">Competidores próximos 90 días</h2>
            <span className="ml-auto text-xs text-gray-400">{competidoresPanel.length} activo{competidoresPanel.length !== 1 ? 's' : ''}</span>
          </div>
          <ul className="divide-y divide-gray-50">
            {competidoresPanel.map((c) => {
              const s = c.semaforo ? SEMAFORO_STYLES[c.semaforo] : null
              const label = c.pesoActual !== null ? calcBadgeLabel(c.pesoActual, c.categoria_peso) : null
              const diasColor =
                c.diasRestantes < 7
                  ? { text: '#D94F3D', weight: 'font-bold' }
                  : c.diasRestantes <= 14
                  ? { text: '#F57C00', weight: 'font-medium' }
                  : { text: '#9E9E9E', weight: 'font-normal' }
              return (
                <li key={c.pacienteId}>
                  <Link
                    href={`/dashboard/pacientes/${c.pacienteId}`}
                    className="flex items-center gap-3 px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    {/* Semaphore dot */}
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: s?.dot ?? '#9E9E9E' }}
                    />
                    {/* Name + competition + días */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900 truncate">{c.nombre}</p>
                        <span
                          className={`text-xs shrink-0 ${diasColor.weight}`}
                          style={{ color: diasColor.text }}
                        >
                          {c.diasRestantes} día{c.diasRestantes !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 truncate">{c.torneo}</p>
                    </div>
                    {/* Metrics */}
                    <div className="flex items-center gap-3 shrink-0">
                      {c.pesoActual !== null && c.kg !== null && (
                        <span className="text-xs text-gray-500 hidden sm:block">
                          Cat. {c.categoria_peso}kg
                          {c.kg > 0 ? ` · −${parseFloat(c.kg.toFixed(3))}kg` : ''}
                        </span>
                      )}
                      {label && s && (
                        <span
                          className="text-xs font-semibold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: s.bg, color: s.text }}
                        >
                          {label}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </main>
  )
}
