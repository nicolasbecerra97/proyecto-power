import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PlanBuilder from '../../nuevo/PlanBuilder'
import type { PlanBuilderInitialData } from '../../nuevo/PlanBuilder'

export default async function EditarPlanPage({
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
    supabase.from('pacientes').select('id, nombre, objetivo').eq('id', id).single(),
    supabase.from('planes_nutricionales').select('*').eq('id', planId).single(),
    supabase
      .from('opciones_comida')
      .select('*')
      .eq('plan_id', planId)
      .order('orden')
      .order('numero_opcion'),
  ])

  if (!paciente || !plan) redirect(`/dashboard/pacientes/${id}`)

  const opcionIds = opciones?.map((o: { id: string }) => o.id) ?? []
  let items: {
    id: string
    opcion_id: string
    alimento_id: string | null
    nombre_alimento: string
    cantidad_gramos: number
    equivalencia_texto: string | null
    calorias: number | null
    proteinas: number | null
    carbohidratos: number | null
    grasas: number | null
    orden: number
  }[] = []

  if (opcionIds.length > 0) {
    const { data } = await supabase
      .from('items_plan')
      .select('*')
      .in('opcion_id', opcionIds)
      .order('orden')
    items = data ?? []
  }

  // Convert DB data back into PlanBuilder state
  const COMIDAS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena']
  const uid = () => Math.random().toString(36).slice(2)

  function itemsFromDB(opcionId: string) {
    return items
      .filter((i) => i.opcion_id === opcionId)
      .sort((a, b) => a.orden - b.orden)
      .map((item) => {
        const isLibre = item.alimento_id === null && item.nombre_alimento !== '' && Number(item.cantidad_gramos) === 0
        if (isLibre) {
          return {
            _id: uid(),
            alimento_id: null,
            nombre_alimento: item.nombre_alimento,
            cantidad_gramos: '0',
            equivalencia_texto: '',
            calorias_100g: 0,
            proteinas_100g: 0,
            carbohidratos_100g: 0,
            grasas_100g: 0,
            isLibre: true as const,
          }
        }
        const g = Number(item.cantidad_gramos) || 1
        return {
          _id: uid(),
          alimento_id: item.alimento_id,
          nombre_alimento: item.nombre_alimento,
          cantidad_gramos: String(item.cantidad_gramos),
          equivalencia_texto: item.equivalencia_texto ?? '',
          calorias_100g: item.calorias != null ? (Number(item.calorias) * 100) / g : 0,
          proteinas_100g: item.proteinas != null ? (Number(item.proteinas) * 100) / g : 0,
          carbohidratos_100g:
            item.carbohidratos != null ? (Number(item.carbohidratos) * 100) / g : 0,
          grasas_100g: item.grasas != null ? (Number(item.grasas) * 100) / g : 0,
          isLibre: false as const,
        }
      })
  }

  function buildMealSection(filterFn: (o: { nombre_comida: string; tipo: string; fase_entrenamiento: string | null; numero_opcion: number }) => boolean) {
    const filtered = (opciones ?? [])
      .filter(filterFn)
      .sort((a: { numero_opcion: number }, b: { numero_opcion: number }) => a.numero_opcion - b.numero_opcion)

    if (filtered.length === 0) {
      return {
        opciones: [{ _id: uid(), items: [{ _id: uid(), alimento_id: null, nombre_alimento: '', cantidad_gramos: '', equivalencia_texto: '', calorias_100g: 0, proteinas_100g: 0, carbohidratos_100g: 0, grasas_100g: 0, isLibre: false }] }],
        activeTab: 0,
      }
    }

    return {
      opciones: filtered.map((op: { id: string }) => ({
        _id: uid(),
        items: itemsFromDB(op.id).length > 0
          ? itemsFromDB(op.id)
          : [{ _id: uid(), alimento_id: null, nombre_alimento: '', cantidad_gramos: '', equivalencia_texto: '', calorias_100g: 0, proteinas_100g: 0, carbohidratos_100g: 0, grasas_100g: 0, isLibre: false }],
      })),
      activeTab: 0,
    }
  }

  const comidas = Object.fromEntries(
    COMIDAS.map((nombre) => [
      nombre,
      buildMealSection(
        (o) => o.nombre_comida === nombre && o.tipo === 'regular'
      ),
    ])
  )

  const entrenamiento = {
    pre: buildMealSection((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'pre'),
    intra: buildMealSection((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'intra'),
    post: buildMealSection((o) => o.tipo === 'entrenamiento' && o.fase_entrenamiento === 'post'),
  }

  const initialData: PlanBuilderInitialData = {
    planId,
    nombre: plan.nombre,
    objetivo_calorias: plan.objetivo_calorias,
    objetivo_proteinas_g: plan.objetivo_proteinas_g,
    objetivo_carbohidratos_g: plan.objetivo_carbohidratos_g,
    objetivo_grasas_g: plan.objetivo_grasas_g,
    consideraciones: plan.consideraciones ?? '',
    comidas,
    entrenamiento,
  }

  return (
    <PlanBuilder
      pacienteId={id}
      pacienteNombre={paciente.nombre}
      pacienteObjetivo={paciente.objetivo ?? null}
      initialData={initialData}
    />
  )
}
