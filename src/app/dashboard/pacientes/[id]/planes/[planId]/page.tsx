import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PlanView from './PlanView'
import type { ItemPlanDB, OpcionConItems, PlanDB } from './PlanView'

const COMIDAS_ORDEN = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena']

export default async function PlanPage({
  params,
}: {
  params: Promise<{ id: string; planId: string }>
}) {
  const { id, planId } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const [{ data: paciente }, { data: plan }, { data: opciones }] = await Promise.all([
    supabase.from('pacientes').select('id, nombre, objetivo_especifico').eq('id', id).single(),
    supabase
      .from('planes_nutricionales')
      .select('*')
      .eq('id', planId)
      .single<PlanDB>(),
    supabase
      .from('opciones_comida')
      .select('*')
      .eq('plan_id', planId)
      .order('orden')
      .order('numero_opcion'),
  ])

  if (!paciente || !plan) redirect(`/dashboard/pacientes/${id}`)

  const opcionIds = (opciones ?? []).map((o: { id: string }) => o.id)
  let items: ItemPlanDB[] = []
  if (opcionIds.length > 0) {
    const { data } = await supabase
      .from('items_plan')
      .select('*')
      .in('opcion_id', opcionIds)
      .order('orden')
      .returns<ItemPlanDB[]>()
    items = data ?? []
  }

  const opcionesConItems: OpcionConItems[] = (opciones ?? []).map(
    (o: Omit<OpcionConItems, 'items'>) => ({
      ...o,
      items: items.filter((i) => i.opcion_id === o.id),
    })
  )

  const comidasData = COMIDAS_ORDEN.map((nombre) => ({
    nombre,
    opciones: opcionesConItems
      .filter((o) => o.nombre_comida === nombre && o.tipo === 'regular')
      .sort((a, b) => a.numero_opcion - b.numero_opcion),
  })).filter((c) => c.opciones.length > 0)

  const entr = {
    pre: opcionesConItems
      .filter((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'pre')
      .sort((a, b) => a.numero_opcion - b.numero_opcion),
    intra: opcionesConItems
      .filter((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'intra')
      .sort((a, b) => a.numero_opcion - b.numero_opcion),
    post: opcionesConItems
      .filter((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'post')
      .sort((a, b) => a.numero_opcion - b.numero_opcion),
  }

  return (
    <PlanView
      plan={plan}
      pacienteNombre={paciente.nombre}
      pacienteObjetivoEspecifico={(paciente as { objetivo_especifico?: string | null }).objetivo_especifico ?? null}
      id={id}
      planId={planId}
      comidasData={comidasData}
      entr={entr}
    />
  )
}
