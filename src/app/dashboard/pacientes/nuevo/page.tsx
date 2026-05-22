'use client'

import { useState, useActionState } from 'react'
import Link from 'next/link'
import { crearPaciente } from '@/app/actions/pacientes'

const objetivos = ['Definición', 'Volumen', 'Pérdida de peso', 'Salud general', 'Rendimiento deportivo']
const horarios = ['Mañana', 'Tarde', 'Noche']

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls =
  'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

export default function NuevoPacientePage() {
  const [state, action, pending] = useActionState(crearPaciente, null)
  const [esCompetidor, setEsCompetidor] = useState(false)
  const today = new Date().toISOString().slice(0, 10)

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
        <Link
          href="/dashboard/pacientes"
          className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Volver"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>
        <div>
          <h1 className="text-[22px] font-bold text-gray-900">Nuevo paciente</h1>
          <p className="text-sm text-gray-400 mt-0.5">Primera consulta</p>
        </div>
      </div>

      <form action={action} className="space-y-5">
        {/* ── Datos personales ── */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Datos personales
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Nombre completo" required>
                <input
                  name="nombre"
                  type="text"
                  required
                  autoFocus
                  placeholder="Ej: María González"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Email">
              <input
                name="email"
                type="email"
                placeholder="maria@email.com"
                className={inputCls}
              />
            </Field>

            <Field label="Teléfono">
              <input
                name="telefono"
                type="tel"
                placeholder="+54 9 11 1234-5678"
                className={inputCls}
              />
            </Field>

            <Field label="Fecha de nacimiento">
              <input
                name="fecha_nacimiento"
                type="date"
                className={inputCls}
              />
            </Field>

            <Field label="Talla (cm)">
              <input
                name="talla_cm"
                type="number"
                step="0.1"
                min="100"
                max="250"
                placeholder="170"
                className={inputCls}
              />
            </Field>
          </div>
        </section>

        {/* ── Entrenamiento y objetivo ── */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Entrenamiento y objetivo
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Objetivo principal">
                <select name="objetivo" className={inputCls}>
                  <option value="">Sin definir</option>
                  {objetivos.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="sm:col-span-2">
              <Field label="Objetivo específico">
                <input
                  name="objetivo_especifico"
                  type="text"
                  placeholder="ej: Nacional 2026 WRPF, Maratón de Buenos Aires, etc."
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Días de entrenamiento por semana">
              <select name="dias_entrenamiento" className={inputCls}>
                <option value="">Sin definir</option>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>
                    {d} día{d > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Horario de entrenamiento">
              <select name="horario_entrenamiento" className={inputCls}>
                <option value="">Sin definir</option>
                {horarios.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {/* ── Competidor ── */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Competidor
          </h2>

          {/* Toggle row */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-700">¿Es competidor?</p>
              <p className="text-xs text-gray-400 mt-0.5">Activa el seguimiento de competencias</p>
            </div>
            <button
              type="button"
              onClick={() => setEsCompetidor((v) => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                esCompetidor ? 'bg-[#27AE60]' : 'bg-gray-200'
              }`}
              aria-pressed={esCompetidor}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                  esCompetidor ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          {esCompetidor && <input type="hidden" name="es_competidor" value="on" />}

          {/* Animated extra fields */}
          <div
            className={`grid transition-[grid-template-rows] duration-200 ${
              esCompetidor ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            }`}
          >
            <div className="overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5">
                <div className="sm:col-span-2">
                  <Field label="Torneo">
                    <input
                      name="torneo"
                      type="text"
                      placeholder="ej: Nacional WRPF 2026"
                      className={inputCls}
                    />
                  </Field>
                </div>

                <Field label="Fecha de pesaje">
                  <input
                    name="fecha_pesaje"
                    type="date"
                    min={today}
                    className={inputCls}
                  />
                </Field>

                <Field label="Categoría de peso (kg)">
                  <input
                    name="categoria_peso"
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="ej: 82.5"
                    className={inputCls}
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Notas de la competencia">
                    <input
                      name="comp_notas"
                      type="text"
                      placeholder="Opcional"
                      className={inputCls}
                    />
                  </Field>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Notas de la consulta ── */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Notas de la consulta
          </h2>
          <textarea
            name="notas"
            rows={5}
            placeholder="Antecedentes, restricciones alimentarias, medicación, observaciones relevantes..."
            className={`${inputCls} resize-none`}
          />
        </section>

        {/* Error */}
        {state?.error && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
            {state.error}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={pending}
            className="bg-primary hover:bg-primary-dark disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition-colors shadow-btn-coral"
          >
            {pending ? 'Guardando...' : 'Guardar paciente'}
          </button>
          <Link
            href="/dashboard/pacientes"
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors px-3 py-2.5"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </main>
  )
}
