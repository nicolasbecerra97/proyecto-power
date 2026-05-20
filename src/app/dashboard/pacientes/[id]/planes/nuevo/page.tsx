import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PlanBuilder from './PlanBuilder'

export default async function NuevoPlanPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: paciente } = await supabase
    .from('pacientes')
    .select('id, nombre, objetivo')
    .eq('id', id)
    .single()

  if (!paciente) redirect('/dashboard/pacientes')

  return (
    <PlanBuilder
      pacienteId={paciente.id}
      pacienteNombre={paciente.nombre}
      pacienteObjetivo={paciente.objetivo ?? null}
    />
  )
}
