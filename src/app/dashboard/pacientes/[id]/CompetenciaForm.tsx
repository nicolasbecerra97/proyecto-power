'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { crearCompetencia } from '@/app/actions/competencias'

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export default function CompetenciaForm({ pacienteId }: { pacienteId: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await crearCompetencia(pacienteId, formData)
      if (result.error) {
        setError(result.error)
        return
      }
      setOpen(false)
      formRef.current?.reset()
      router.refresh()
    })
  }

  const inputCls =
    'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400 transition-colors'

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-sm font-medium text-[#27AE60] hover:text-[#219A52] transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Nueva competencia
      </button>
    )
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Nueva competencia</p>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(null) }}
          className="p-1 text-gray-300 hover:text-gray-500 rounded transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Torneo</label>
          <input
            name="torneo"
            type="text"
            required
            placeholder="Ej: Nacional WRPF 2026"
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Fecha de pesaje</label>
          <input
            name="fecha_pesaje"
            type="date"
            required
            min={todayISO()}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">
            Categoría <span className="text-gray-400 font-normal">(kg)</span>
          </label>
          <input
            name="categoria_peso"
            type="number"
            step="0.5"
            min="40"
            max="200"
            required
            placeholder="Ej: 82.5"
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1.5">
            Notas <span className="text-gray-400 font-normal">(opcional)</span>
          </label>
          <input
            name="notas"
            type="text"
            placeholder="Ej: -82.5kg, saque agua la noche anterior"
            className={inputCls}
          />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-1.5 bg-[#27AE60] hover:bg-[#219A52] disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {isPending ? 'Guardando...' : 'Guardar competencia'}
        </button>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(null) }}
          className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
