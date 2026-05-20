import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import BadgeEstado from '@/components/BadgeEstado'
import PesoChart from './PesoChart'
import RegistroPesoForm from './RegistroPesoForm'
import RegistroPesoTabla from './RegistroPesoTabla'
import AntropometriaSection from './AntropometriaSection'

// ─── helpers ────────────────────────────────────────────────────────────────

function parseDate(iso: string): Date {
  // Date-only strings (YYYY-MM-DD) are treated as UTC by JS — add noon local time
  // to prevent the date from shifting back one day in UTC-offset timezones.
  // Full ISO timestamps already carry timezone info so they're passed through as-is.
  return iso.includes('T') ? new Date(iso) : new Date(iso + 'T12:00:00')
}

function calcularEdad(fechaNacimiento: string | null): number | null {
  if (!fechaNacimiento) return null
  const hoy = new Date()
  const nac = parseDate(fechaNacimiento)
  const edad = hoy.getFullYear() - nac.getFullYear()
  const cumplioEsteAnio =
    hoy.getMonth() > nac.getMonth() ||
    (hoy.getMonth() === nac.getMonth() && hoy.getDate() >= nac.getDate())
  return cumplioEsteAnio ? edad : edad - 1
}

function formatFecha(iso: string | null): string {
  if (!iso) return '—'
  return parseDate(iso).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ─── sub-components ──────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start gap-4 py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span className="text-sm text-gray-900 text-right">{value ?? '—'}</span>
    </div>
  )
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3 text-gray-400">
        {icon}
      </div>
      <p className="text-sm text-gray-400">{text}</p>
    </div>
  )
}

// ─── types ───────────────────────────────────────────────────────────────────

type Paciente = {
  id: string
  nombre: string
  email: string | null
  telefono: string | null
  fecha_nacimiento: string | null
  talla_cm: number | null
  objetivo: string | null
  objetivo_especifico: string | null
  dias_entrenamiento: number | null
  horario_entrenamiento: string | null
  notas: string | null
  estado: string
  creado_en: string
}

type RegistroPeso = {
  id: string
  fecha: string
  peso_kg: number
  dia_semana: string | null
  notas: string | null
}

type PlanNutricional = {
  id: string
  nombre: string
  estado: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  creado_en: string
}

// ─── page ────────────────────────────────────────────────────────────────────

export default async function PacientePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const [
    { data: paciente },
    { data: pesos },
    { data: planes },
  ] = await Promise.all([
    supabase.from('pacientes').select('*').eq('id', id).single<Paciente>(),
    supabase
      .from('registros_peso')
      .select('id, fecha, peso_kg, dia_semana, notas')
      .eq('paciente_id', id)
      .eq('activo', true)
      .order('fecha', { ascending: false })
      .returns<RegistroPeso[]>(),
    supabase
      .from('planes_nutricionales')
      .select(
        'id, nombre, estado, objetivo_calorias, objetivo_proteinas_g, objetivo_carbohidratos_g, objetivo_grasas_g, creado_en'
      )
      .eq('paciente_id', id)
      .order('creado_en', { ascending: false })
      .returns<PlanNutricional[]>(),
  ])

  if (!paciente) redirect('/dashboard/pacientes')

  const edad = calcularEdad(paciente.fecha_nacimiento)

  const ultimoPeso = pesos?.[0] ?? null
  const anteriorPeso = pesos?.[1] ?? null
  const diferenciaPeso =
    ultimoPeso && anteriorPeso
      ? +(ultimoPeso.peso_kg - anteriorPeso.peso_kg).toFixed(2)
      : null

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start gap-4">
        <Link
          href="/dashboard/pacientes"
          className="mt-0.5 p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
          aria-label="Volver"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-primary-soft flex items-center justify-center shrink-0">
              <span className="text-primary text-lg font-bold">
                {paciente.nombre.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-semibold text-gray-900">{paciente.nombre}</h1>
                <BadgeEstado estado={paciente.estado} />
              </div>
              <p className="text-sm text-gray-400 mt-0.5">
                Paciente desde {formatFecha(paciente.creado_en)}
                {paciente.objetivo ? ` · ${paciente.objetivo}` : ''}
              </p>
            </div>

            {/* Peso actual en el header */}
            <div className="ml-auto shrink-0 text-right">
              {ultimoPeso ? (
                <>
                  <div className="flex items-baseline gap-1.5 justify-end">
                    <span className="text-2xl font-bold text-gray-900">{ultimoPeso.peso_kg}</span>
                    <span className="text-sm text-gray-400">kg</span>
                    {diferenciaPeso !== null && diferenciaPeso !== 0 && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-sm font-semibold ${
                          diferenciaPeso < 0 ? 'text-[#27AE60]' : 'text-[#D94F3D]'
                        }`}
                      >
                        {diferenciaPeso < 0 ? (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                          </svg>
                        )}
                        {diferenciaPeso > 0 ? '+' : ''}{diferenciaPeso} kg
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatFecha(ultimoPeso.fecha)}
                    {ultimoPeso.dia_semana ? ` · ${ultimoPeso.dia_semana}` : ''}
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-400 italic">Sin registros aún</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Body: 2-col layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Datos personales */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">
              Datos personales
            </h2>
            <InfoRow
              label="Email"
              value={
                paciente.email ? (
                  <a
                    href={`mailto:${paciente.email}`}
                    className="text-[#27AE60] hover:underline"
                  >
                    {paciente.email}
                  </a>
                ) : null
              }
            />
            <InfoRow label="Teléfono" value={paciente.telefono} />
            <InfoRow
              label="Fecha de nacimiento"
              value={
                paciente.fecha_nacimiento
                  ? `${formatFecha(paciente.fecha_nacimiento)}${edad !== null ? ` (${edad} años)` : ''}`
                  : null
              }
            />
            <InfoRow
              label="Talla"
              value={paciente.talla_cm ? `${paciente.talla_cm} cm` : null}
            />
          </section>

          {/* Entrenamiento */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">
              Entrenamiento
            </h2>
            <InfoRow label="Objetivo" value={paciente.objetivo} />
            {paciente.objetivo_especifico && (
              <InfoRow label="Objetivo específico" value={paciente.objetivo_especifico} />
            )}
            <InfoRow
              label="Frecuencia"
              value={
                paciente.dias_entrenamiento
                  ? `${paciente.dias_entrenamiento} día${paciente.dias_entrenamiento > 1 ? 's' : ''} por semana`
                  : null
              }
            />
            <InfoRow label="Horario" value={paciente.horario_entrenamiento} />
          </section>

          {/* Notas */}
          {paciente.notas && (
            <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">
                Notas de la consulta
              </h2>
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {paciente.notas}
              </p>
            </section>
          )}
        </div>

        {/* Right column — Planes */}
        <div className="space-y-5">
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Planes nutricionales</h2>
                <span className="text-xs text-gray-400">{planes?.length ?? 0} plan{planes?.length !== 1 ? 'es' : ''}</span>
              </div>
              <Link
                href={`/dashboard/pacientes/${id}/planes/nuevo`}
                className="flex items-center gap-1 text-xs text-primary hover:text-primary-dark font-medium transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Nuevo plan
              </Link>
            </div>

            {!planes?.length ? (
              <EmptyState
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                }
                text="Sin planes aún"
              />
            ) : (
              <ul className="divide-y divide-gray-50">
                {planes.map((plan) => (
                  <li key={plan.id}>
                    <Link
                      href={`/dashboard/pacientes/${id}/planes/${plan.id}`}
                      className="block px-5 py-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <p className="text-sm font-medium text-gray-900 leading-snug">
                          {plan.nombre}
                        </p>
                        <BadgeEstado estado={plan.estado} className="px-2 py-0.5 shrink-0" />
                      </div>
                      {(plan.objetivo_calorias ||
                        plan.objetivo_proteinas_g ||
                        plan.objetivo_carbohidratos_g ||
                        plan.objetivo_grasas_g) && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-400">
                          {plan.objetivo_calorias && (
                            <span>{plan.objetivo_calorias} kcal</span>
                          )}
                          {plan.objetivo_proteinas_g && (
                            <span>{plan.objetivo_proteinas_g}g prot.</span>
                          )}
                          {plan.objetivo_carbohidratos_g && (
                            <span>{plan.objetivo_carbohidratos_g}g carb.</span>
                          )}
                          {plan.objetivo_grasas_g && (
                            <span>{plan.objetivo_grasas_g}g grasas</span>
                          )}
                        </div>
                      )}
                      <p className="text-xs text-gray-300 mt-1.5">{formatFecha(plan.creado_en)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* ── Registros de peso ── */}
      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Registros de peso</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {pesos?.length ?? 0} registro{(pesos?.length ?? 0) !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="px-6 py-5 border-b border-gray-50">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Nuevo registro
          </p>
          <RegistroPesoForm pacienteId={id} />
        </div>

        {/* Chart */}
        {pesos && pesos.length >= 2 && (
          <div className="px-6 py-5 border-b border-gray-50">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
              Evolución
            </p>
            <PesoChart registros={pesos.map((r) => ({ fecha: r.fecha, peso_kg: r.peso_kg }))} />
          </div>
        )}

        {/* Table */}
        <RegistroPesoTabla
          initialRegistros={pesos ?? []}
          pacienteId={id}
        />
      </section>

      {/* ── Antropometría ISAK ── */}
      <AntropometriaSection pacienteId={id} />
    </main>
  )
}
