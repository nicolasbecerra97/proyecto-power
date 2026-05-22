'use client'

import { useState, useTransition } from 'react'
import { actualizarPerfil } from '@/app/actions/auth'

export default function PerfilForm({ currentNombre }: { currentNombre: string }) {
  const [nombre, setNombre] = useState(currentNombre)
  const [isPending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const inputCls =
    'w-full border-[1.5px] border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60] bg-white placeholder:text-gray-400'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    const fd = new FormData()
    fd.set('nombre', nombre)
    startTransition(async () => {
      const result = await actualizarPerfil(fd)
      if (result?.error) {
        setMsg({ type: 'error', text: result.error })
      } else {
        setMsg({ type: 'success', text: 'Nombre actualizado. Se verá en el próximo inicio de sesión o recarga.' })
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Nombre para el saludo
        </label>
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej: Gino"
          maxLength={50}
          className={inputCls}
        />
        <p className="text-xs text-gray-400 mt-1.5">
          Aparece en el saludo del dashboard: &ldquo;Buenos días, {nombre || '…'}&rdquo;
        </p>
      </div>

      {msg && (
        <div
          className={`rounded-lg px-4 py-3 text-sm border ${
            msg.type === 'success'
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending || !nombre.trim()}
        className="bg-primary hover:bg-primary-dark disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-btn-coral"
      >
        {isPending ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </form>
  )
}
