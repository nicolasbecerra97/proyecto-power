'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { editarAlimento, toggleActivo } from '@/app/actions/alimentos'
import { categorias } from './constants'

// ─── Types ────────────────────────────────────────────────────────────────────

export type AlimentoDB = {
  id: string
  nombre: string
  marca: string | null
  categoria: string | null
  calorias_100g: number | null
  proteinas_100g: number | null
  carbohidratos_100g: number | null
  grasas_100g: number | null
  fibra_100g: number | null
  equivalencia_comun: string | null
  verificado: boolean
  fuente: string
  activo: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const categoriaBadge: Record<string, string> = {
  carnes: 'bg-red-50 text-red-700',
  huevos: 'bg-yellow-50 text-yellow-700',
  lácteos: 'bg-blue-50 text-blue-700',
  cereales: 'bg-amber-50 text-amber-700',
  panificados: 'bg-orange-50 text-orange-700',
  legumbres: 'bg-lime-50 text-lime-700',
  verduras: 'bg-[#E8F5E9] text-[#2E7D32]',
  frutas: 'bg-pink-50 text-pink-700',
  aceites: 'bg-yellow-50 text-yellow-600',
  grasas: 'bg-purple-50 text-purple-700',
  otros: 'bg-gray-100 text-gray-500',
}

function Num({ value }: { value: number | null }) {
  if (value === null || value === undefined) return <span className="text-gray-300">—</span>
  return <>{value}</>
}

// ─── EditModal ────────────────────────────────────────────────────────────────

function EditModal({
  alimento,
  onClose,
  onSuccess,
}: {
  alimento: AlimentoDB
  onClose: () => void
  onSuccess: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await editarAlimento(alimento.id, formData)
      if (result?.error) {
        setError(result.error)
      } else {
        onSuccess()
      }
    })
  }

  const inputCls =
    'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'
  const macroInputCls =
    'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 text-right focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />

      <div className="relative bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-[#F8F9FA] rounded-t-2xl">
          <h2 className="text-[15px] font-semibold text-gray-900">Editar alimento</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Nombre */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input name="nombre" type="text" required defaultValue={alimento.nombre} className={inputCls} />
          </div>

          {/* Marca + Categoría */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Marca</label>
              <input name="marca" type="text" defaultValue={alimento.marca ?? ''} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Categoría</label>
              <select name="categoria" defaultValue={alimento.categoria ?? ''} className={inputCls}>
                <option value="">Sin categoría</option>
                {categorias.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Macros */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Macros por 100g
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { name: 'calorias_100g', label: 'Calorías', hint: 'kcal', value: alimento.calorias_100g },
                  { name: 'proteinas_100g', label: 'Proteínas', hint: 'g', value: alimento.proteinas_100g },
                  { name: 'carbohidratos_100g', label: 'Carbohidratos', hint: 'g', value: alimento.carbohidratos_100g },
                  { name: 'grasas_100g', label: 'Grasas', hint: 'g', value: alimento.grasas_100g },
                  { name: 'fibra_100g', label: 'Fibra', hint: 'g', value: alimento.fibra_100g },
                ] as const
              ).map(({ name, label, hint, value }) => (
                <div key={name}>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    {label} <span className="text-gray-400">({hint})</span>
                  </label>
                  <input
                    name={name}
                    type="number"
                    step="0.1"
                    min="0"
                    defaultValue={value ?? ''}
                    placeholder="0"
                    className={macroInputCls}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Equivalencia */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Equivalencia casera
            </label>
            <input
              name="equivalencia_comun"
              type="text"
              defaultValue={alimento.equivalencia_comun ?? ''}
              placeholder="Ej: 1 taza ≈ 240ml"
              className={inputCls}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="bg-primary hover:bg-primary-dark disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-btn-coral"
            >
              {isPending ? 'Guardando...' : 'Guardar cambios'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 transition-colors px-3 py-2.5"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── AlimentosTable ───────────────────────────────────────────────────────────

export default function AlimentosTable({
  initialAlimentos,
}: {
  initialAlimentos: AlimentoDB[]
}) {
  const router = useRouter()
  const [alimentos, setAlimentos] = useState(initialAlimentos)
  const [editingAlimento, setEditingAlimento] = useState<AlimentoDB | null>(null)
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    setAlimentos(initialAlimentos)
  }, [initialAlimentos])

  async function handleToggle(alimento: AlimentoDB) {
    if (togglingIds.has(alimento.id)) return
    const newActivo = !alimento.activo

    setAlimentos((prev) =>
      prev.map((a) => (a.id === alimento.id ? { ...a, activo: newActivo } : a))
    )
    setTogglingIds((prev) => new Set(prev).add(alimento.id))

    const result = await toggleActivo(alimento.id, newActivo)

    setTogglingIds((prev) => {
      const next = new Set(prev)
      next.delete(alimento.id)
      return next
    })

    if (result.error) {
      setAlimentos((prev) =>
        prev.map((a) => (a.id === alimento.id ? { ...a, activo: alimento.activo } : a))
      )
    }
  }

  function handleEditSuccess() {
    setEditingAlimento(null)
    router.refresh()
  }

  return (
    <>
      {editingAlimento && (
        <EditModal
          alimento={editingAlimento}
          onClose={() => setEditingAlimento(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-260px)]">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-gray-100 border-b border-gray-200">
                <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-6 py-3">
                  Alimento
                </th>
                <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3 hidden md:table-cell">
                  Categoría
                </th>
                <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3">
                  kcal
                </th>
                <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3 hidden sm:table-cell">
                  Prot
                </th>
                <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3 hidden sm:table-cell">
                  Carb
                </th>
                <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3 hidden sm:table-cell">
                  Gras
                </th>
                <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em] px-4 py-3 hidden lg:table-cell">
                  Fuente
                </th>
                <th className="px-4 py-3 w-28" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {alimentos.map((a) => (
                <tr
                  key={a.id}
                  className={`transition-colors ${
                    a.activo ? 'hover:bg-gray-50/50' : 'bg-gray-50/30 hover:bg-gray-50/60'
                  }`}
                >
                  <td className="px-6 py-4">
                    <p
                      className={`font-medium ${
                        a.activo ? 'text-gray-900' : 'text-gray-400 line-through'
                      }`}
                    >
                      {a.nombre}
                    </p>
                    {a.marca && <p className="text-xs text-gray-400 mt-0.5">{a.marca}</p>}
                  </td>
                  <td className="px-4 py-4 hidden md:table-cell">
                    {a.categoria ? (
                      <span
                        className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full ${
                          a.activo
                            ? (categoriaBadge[a.categoria] ?? 'bg-gray-100 text-gray-500')
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {a.categoria}
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-gray-700">
                    <Num value={a.calorias_100g} />
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-gray-700 hidden sm:table-cell">
                    <Num value={a.proteinas_100g} />
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-gray-700 hidden sm:table-cell">
                    <Num value={a.carbohidratos_100g} />
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-gray-700 hidden sm:table-cell">
                    <Num value={a.grasas_100g} />
                  </td>
                  <td className="px-4 py-4 text-right hidden lg:table-cell">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        a.fuente === 'manual'
                          ? 'bg-[#E8F5E9] text-[#2E7D32]'
                          : 'bg-[#F0F4FF] text-[#5C7CFA]'
                      }`}
                    >
                      {a.fuente === 'manual' ? 'manual' : a.fuente}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingAlimento(a)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 px-2.5 py-1.5 rounded-md transition-colors"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2a2 2 0 01.586-1.414z" />
                        </svg>
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(a)}
                        disabled={togglingIds.has(a.id)}
                        title={a.activo ? 'Desactivar' : 'Activar'}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${
                          a.activo ? 'bg-[#27AE60]' : 'bg-[#BDBDBD]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                            a.activo ? 'translate-x-[19px]' : 'translate-x-[2px]'
                          }`}
                        />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-gray-50 bg-gray-50/40">
          <p className="text-xs text-gray-400">
            Valores por 100g · Prot = proteínas · Carb = carbohidratos · Gras = grasas
          </p>
        </div>
      </div>
    </>
  )
}
