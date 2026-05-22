'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { registrarPeso, actualizarPeso } from '@/app/actions/pacientes'

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatFecha(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

type Confirmacion = {
  registroId: string
  pesoActual: number
  fechaDisplay: string
  pesoNuevo: number
  diaNuevo: string | null
  notasNuevo: string | null
}

export default function RegistroPesoForm({ pacienteId }: { pacienteId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isUpdating, startUpdating] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    setConfirmacion(null)
    const formData = new FormData(e.currentTarget)
    const pesoNuevo = Number((formData.get('peso_kg') as string).trim())
    const diaNuevo = (formData.get('dia_semana') as string) || null
    const notasNuevo = (formData.get('notas') as string).trim() || null

    startTransition(async () => {
      const result = await registrarPeso(pacienteId, formData)
      if (!result) {
        setSuccess(true)
        router.refresh()
        formRef.current?.reset()
        const dateInput = formRef.current?.querySelector<HTMLInputElement>('input[name="fecha"]')
        if (dateInput) dateInput.value = todayISO()
        setTimeout(() => setSuccess(false), 3000)
        return
      }
      if (result.yaExiste && result.registroExistente) {
        setConfirmacion({
          registroId: result.registroExistente.id,
          pesoActual: result.registroExistente.peso_kg,
          fechaDisplay: formatFecha(result.registroExistente.fecha),
          pesoNuevo,
          diaNuevo,
          notasNuevo,
        })
        return
      }
      if (result.error) {
        setError(result.error)
      }
    })
  }

  function handleCancelar() {
    setConfirmacion(null)
  }

  function handleActualizar() {
    if (!confirmacion) return
    startUpdating(async () => {
      const result = await actualizarPeso(
        pacienteId,
        confirmacion.registroId,
        confirmacion.pesoNuevo,
        confirmacion.diaNuevo,
        confirmacion.notasNuevo
      )
      if (result?.error) {
        setError(result.error)
        setConfirmacion(null)
        return
      }
      setConfirmacion(null)
      setSuccess(true)
      router.refresh()
      formRef.current?.reset()
      const dateInput = formRef.current?.querySelector<HTMLInputElement>('input[name="fecha"]')
      if (dateInput) dateInput.value = todayISO()
      setTimeout(() => setSuccess(false), 3000)
    })
  }

  const inputCls =
    'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400 transition-colors'

  return (
    <div className="space-y-3">
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Fecha */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Fecha</label>
            <input
              name="fecha"
              type="date"
              required
              defaultValue={todayISO()}
              className={inputCls}
            />
          </div>

          {/* Peso */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Peso <span className="text-gray-400 font-normal">(kg)</span>
            </label>
            <input
              name="peso_kg"
              type="number"
              step="0.001"
              min="20"
              max="500"
              required
              placeholder="Ej: 72.500"
              className={inputCls}
            />
          </div>

          {/* Día */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Día</label>
            <select name="dia_semana" className={inputCls}>
              <option value="">Otro</option>
              <option value="Martes">Martes</option>
              <option value="Viernes">Viernes</option>
            </select>
          </div>

          {/* Notas */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Notas <span className="text-gray-400 font-normal">(opcional)</span>
            </label>
            <input
              name="notas"
              type="text"
              placeholder="Ej: en ayunas"
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isPending || isUpdating}
            className="inline-flex items-center gap-1.5 bg-[#27AE60] hover:bg-[#219A52] disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {isPending ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Guardando...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Registrar peso
              </>
            )}
          </button>

          {success && (
            <span className="flex items-center gap-1.5 text-sm text-[#27AE60] font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Registrado
            </span>
          )}

          {error && (
            <span className="text-sm text-red-600">{error}</span>
          )}
        </div>
      </form>

      {/* Confirmación de duplicado */}
      {confirmacion && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
          <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <p className="text-sm text-amber-800 flex-1">
            Ya hay un registro para el <span className="font-semibold">{confirmacion.fechaDisplay}</span>: {confirmacion.pesoActual} kg. ¿Querés actualizarlo?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancelar}
              disabled={isUpdating}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleActualizar}
              disabled={isUpdating}
              className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              {isUpdating ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Actualizando...
                </>
              ) : (
                `Actualizar a ${confirmacion.pesoNuevo} kg`
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
