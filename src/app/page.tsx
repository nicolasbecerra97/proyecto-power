'use client'

import { useActionState } from 'react'
import Image from 'next/image'
import { login } from '@/app/actions/auth'

export default function Home() {
  const [state, action, pending] = useActionState(login, null)

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface">
      <div className="bg-white p-8 rounded-2xl shadow-modal border border-gray-200 w-full max-w-md">

        <div className="text-center mb-8">
          <div className="flex justify-center mb-5">
            <Image
              src="/images/logoGinoNutricion.png"
              alt="Gino Nutrición"
              width={200}
              height={80}
              className="h-20 w-auto object-contain"
              priority
            />
          </div>
          <h1 className="text-[22px] font-bold text-gray-900">Proyecto Power</h1>
          <p className="text-gray-500 text-sm mt-1">Iniciá sesión para continuar</p>
        </div>

        <form action={action} className="space-y-4">
          <div>
            <label className="text-[13px] font-medium text-gray-700 block mb-1.5">
              Email
            </label>
            <input
              type="email"
              name="email"
              placeholder="gino@proyectopower.com"
              required
              className="w-full border-[1.5px] border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
            />
          </div>

          <div>
            <label className="text-[13px] font-medium text-gray-700 block mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              required
              className="w-full border-[1.5px] border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-[3px] focus:ring-[#27AE60]/10 focus:border-[#27AE60]"
            />
          </div>

          {state?.error && (
            <p className="text-sm text-red-600">{state.error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full bg-primary hover:bg-primary-dark disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors shadow-btn-coral"
          >
            {pending ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

      </div>
    </main>
  )
}
