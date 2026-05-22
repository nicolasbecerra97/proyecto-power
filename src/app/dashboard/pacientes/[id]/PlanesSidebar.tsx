'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import BadgeEstado from '@/components/BadgeEstado'
import { cambiarEstadoPlan } from '@/app/actions/planes'

type Plan = {
  id: string
  nombre: string
  estado: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  creado_en: string
}

function formatFecha(iso: string) {
  return new Date(iso.includes('T') ? iso : iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function PlanRow({
  plan,
  pacienteId,
  onEstadoChange,
}: {
  plan: Plan
  pacienteId: string
  onEstadoChange: (planId: string, nuevoEstado: string) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleArchivar() {
    startTransition(async () => {
      const result = await cambiarEstadoPlan(plan.id, pacienteId, 'archivado')
      if (!result.error) {
        onEstadoChange(plan.id, 'archivado')
        setConfirming(false)
      }
    })
  }

  function handleActivar() {
    startTransition(async () => {
      const result = await cambiarEstadoPlan(plan.id, pacienteId, 'activo')
      if (!result.error) {
        onEstadoChange(plan.id, 'activo')
      }
    })
  }

  return (
    <li className={`transition-opacity ${plan.estado === 'archivado' ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-2 px-5 py-4 hover:bg-gray-50 transition-colors">
        {/* Clickable plan name area */}
        <Link
          href={`/dashboard/pacientes/${pacienteId}/planes/${plan.id}`}
          className="flex-1 min-w-0"
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <p className="text-sm font-medium text-gray-900 leading-snug truncate">{plan.nombre}</p>
            <BadgeEstado estado={plan.estado} className="px-2 py-0.5 shrink-0" />
          </div>
          {(plan.objetivo_calorias ||
            plan.objetivo_proteinas_g ||
            plan.objetivo_carbohidratos_g ||
            plan.objetivo_grasas_g) && (
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-400">
              {plan.objetivo_calorias && <span>{plan.objetivo_calorias} kcal</span>}
              {plan.objetivo_proteinas_g && <span>{plan.objetivo_proteinas_g}g prot.</span>}
            </div>
          )}
          <p className="text-xs text-gray-300 mt-1">{formatFecha(plan.creado_en)}</p>
        </Link>

        {/* Toggle button */}
        <div className="shrink-0 mt-0.5">
          {confirming ? (
            <div className="flex flex-col gap-1 items-end">
              <p className="text-xs text-gray-500 text-right leading-tight">¿Archivar?</p>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={handleArchivar}
                  disabled={isPending}
                  className="text-xs font-medium px-2 py-0.5 rounded bg-gray-700 text-white hover:bg-gray-900 disabled:opacity-50"
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="text-xs font-medium px-2 py-0.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  No
                </button>
              </div>
            </div>
          ) : plan.estado === 'activo' ? (
            <button
              type="button"
              title="Archivar plan"
              onClick={() => setConfirming(true)}
              disabled={isPending}
              className="p-1.5 text-gray-300 hover:text-gray-500 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-40"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8l1 12a2 2 0 002 2h8a2 2 0 002-2L19 8" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              title="Activar plan"
              onClick={handleActivar}
              disabled={isPending}
              className="p-1.5 text-[#27AE60] hover:bg-[#E8F5E9] rounded-md transition-colors disabled:opacity-40"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

export default function PlanesSidebar({
  initialPlanes,
  pacienteId,
}: {
  initialPlanes: Plan[]
  pacienteId: string
}) {
  const [planes, setPlanes] = useState(initialPlanes)

  function handleEstadoChange(planId: string, nuevoEstado: string) {
    setPlanes((prev) => {
      const updated = prev.map((p) => {
        if (p.id === planId) return { ...p, estado: nuevoEstado }
        if (nuevoEstado === 'activo' && p.estado === 'activo') return { ...p, estado: 'archivado' }
        return p
      })
      return updated
    })
  }

  if (planes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-3 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <p className="text-sm text-gray-400">Sin planes aún</p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-gray-50">
      {planes.map((plan) => (
        <PlanRow
          key={plan.id}
          plan={plan}
          pacienteId={pacienteId}
          onEstadoChange={handleEstadoChange}
        />
      ))}
    </ul>
  )
}
