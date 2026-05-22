'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { crearAlimento } from '@/app/actions/alimentos'
import { categorias } from '../constants'

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
        {hint && <span className="text-gray-400 font-normal ml-1.5">({hint})</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls =
  'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

const macroInputCls =
  'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 text-right focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

export default function NuevoAlimentoPage() {
  const [state, action, pending] = useActionState(crearAlimento, null)

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Link
          href="/dashboard/alimentos"
          className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Volver"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-[22px] font-bold text-gray-900">Nuevo alimento</h1>
          <p className="text-sm text-gray-500 mt-0.5">Valores por 100g</p>
        </div>
      </div>

      <form action={action} className="space-y-5">
        {/* Identificación */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Identificación
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Nombre" required>
                <input
                  name="nombre"
                  type="text"
                  required
                  autoFocus
                  placeholder="Ej: Pechuga de pollo cocida"
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Marca">
              <input
                name="marca"
                type="text"
                placeholder="Ej: La Serenísima"
                className={inputCls}
              />
            </Field>
            <Field label="Categoría">
              <select name="categoria" className={inputCls}>
                <option value="">Sin categoría</option>
                {categorias.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {/* Macros por 100g */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Macros por 100g
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label="Calorías" hint="kcal">
              <input
                name="calorias_100g"
                type="number"
                step="0.1"
                min="0"
                placeholder="0"
                className={macroInputCls}
              />
            </Field>
            <Field label="Proteínas" hint="g">
              <input
                name="proteinas_100g"
                type="number"
                step="0.1"
                min="0"
                placeholder="0"
                className={macroInputCls}
              />
            </Field>
            <Field label="Carbohidratos" hint="g">
              <input
                name="carbohidratos_100g"
                type="number"
                step="0.1"
                min="0"
                placeholder="0"
                className={macroInputCls}
              />
            </Field>
            <Field label="Grasas" hint="g">
              <input
                name="grasas_100g"
                type="number"
                step="0.1"
                min="0"
                placeholder="0"
                className={macroInputCls}
              />
            </Field>
          </div>
        </section>

        {/* Equivalencia */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-card p-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-5">
            Equivalencia casera
          </h2>
          <Field label="Medida práctica" hint="opcional">
            <input
              name="equivalencia_comun"
              type="text"
              placeholder="Ej: 1 taza ≈ 240ml · 1 rebanada ≈ 25g"
              className={inputCls}
            />
          </Field>
          <p className="text-xs text-gray-400 mt-2">
            Se muestra en el buscador del constructor de planes para facilitar la estimación de porciones.
          </p>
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
            {pending ? 'Guardando...' : 'Guardar alimento'}
          </button>
          <Link
            href="/dashboard/alimentos"
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors px-3 py-2.5"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </main>
  )
}
