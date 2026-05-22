'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { editarPaciente } from '@/app/actions/pacientes'

const OBJETIVOS = ['Definición', 'Volumen', 'Pérdida de peso', 'Salud general', 'Rendimiento deportivo']
const HORARIOS = ['Mañana', 'Tarde', 'Noche']

export type PacienteEditable = {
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
  es_competidor: boolean
}

const inputCls =
  'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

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

export default function EditarPacienteForm({ paciente }: { paciente: PacienteEditable }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [esCompetidor, setEsCompetidor] = useState(paciente.es_competidor)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await editarPaciente(paciente.id, formData)
      if (result?.error) {
        setError(result.error)
      } else {
        router.push(`/dashboard/pacientes/${paciente.id}`)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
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
                defaultValue={paciente.nombre}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Email">
            <input
              name="email"
              type="email"
              defaultValue={paciente.email ?? ''}
              className={inputCls}
            />
          </Field>
          <Field label="Teléfono">
            <input
              name="telefono"
              type="tel"
              defaultValue={paciente.telefono ?? ''}
              className={inputCls}
            />
          </Field>
          <Field label="Fecha de nacimiento">
            <input
              name="fecha_nacimiento"
              type="date"
              defaultValue={paciente.fecha_nacimiento ?? ''}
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
              defaultValue={paciente.talla_cm ?? ''}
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
              <select name="objetivo" defaultValue={paciente.objetivo ?? ''} className={inputCls}>
                <option value="">Sin definir</option>
                {OBJETIVOS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Objetivo específico">
              <input
                name="objetivo_especifico"
                type="text"
                defaultValue={paciente.objetivo_especifico ?? ''}
                placeholder="ej: Nacional 2026 WRPF, Maratón de Buenos Aires, etc."
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Días de entrenamiento por semana">
            <select
              name="dias_entrenamiento"
              defaultValue={paciente.dias_entrenamiento ?? ''}
              className={inputCls}
            >
              <option value="">Sin definir</option>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d} día{d > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Horario de entrenamiento">
            <select
              name="horario_entrenamiento"
              defaultValue={paciente.horario_entrenamiento ?? ''}
              className={inputCls}
            >
              <option value="">Sin definir</option>
              {HORARIOS.map((h) => (
                <option key={h} value={h}>{h}</option>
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
      </section>

      {/* ── Notas de la consulta ── */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
          Notas de la consulta
        </h2>
        <textarea
          name="notas"
          rows={5}
          defaultValue={paciente.notas ?? ''}
          placeholder="Antecedentes, restricciones alimentarias, medicación, observaciones relevantes..."
          className={`${inputCls} resize-none`}
        />
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="bg-primary hover:bg-primary-dark disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition-colors shadow-btn-coral"
        >
          {isPending ? 'Guardando...' : 'Guardar cambios'}
        </button>
        <Link
          href={`/dashboard/pacientes/${paciente.id}`}
          className="text-sm text-gray-500 hover:text-gray-700 transition-colors px-3 py-2.5"
        >
          Cancelar
        </Link>
      </div>
    </form>
  )
}
