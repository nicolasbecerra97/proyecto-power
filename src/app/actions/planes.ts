'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export type ItemInput = {
  alimento_id: string | null
  nombre_alimento: string
  cantidad_gramos: number
  equivalencia_texto: string
  calorias: number
  proteinas: number
  carbohidratos: number
  grasas: number
  orden: number
}

export type OpcionInput = {
  nombre_comida: string
  orden: number
  numero_opcion: number
  tipo: 'regular' | 'entrenamiento'
  fase_entrenamiento?: 'pre' | 'intra' | 'post'
  items: ItemInput[]
}

export type PlanInput = {
  paciente_id: string
  nombre: string
  objetivo_calorias: number | null
  objetivo_proteinas_g: number | null
  objetivo_carbohidratos_g: number | null
  objetivo_grasas_g: number | null
  consideraciones: string
  opciones: OpcionInput[]
}

export async function guardarPlan(
  plan: PlanInput
): Promise<{ error?: string; id?: string }> {
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { data: planData, error: planError } = await supabase
    .from('planes_nutricionales')
    .insert({
      paciente_id: plan.paciente_id,
      nombre: plan.nombre,
      objetivo_calorias: plan.objetivo_calorias,
      objetivo_proteinas_g: plan.objetivo_proteinas_g,
      objetivo_carbohidratos_g: plan.objetivo_carbohidratos_g,
      objetivo_grasas_g: plan.objetivo_grasas_g,
      consideraciones: plan.consideraciones || null,
      estado: 'activo',
    })
    .select('id')
    .single()

  if (planError) return { error: `Error al crear el plan: ${planError.message}` }

  const planId = planData.id

  for (const opcion of plan.opciones) {
    if (opcion.items.length === 0) continue

    const { data: opcionData, error: opcionError } = await supabase
      .from('opciones_comida')
      .insert({
        plan_id: planId,
        nombre_comida: opcion.nombre_comida,
        orden: opcion.orden,
        numero_opcion: opcion.numero_opcion,
        tipo: opcion.tipo,
        fase_entrenamiento: opcion.fase_entrenamiento ?? null,
      })
      .select('id')
      .single()

    if (opcionError) return { error: `Error al crear opción: ${opcionError.message}` }

    const { error: itemsError } = await supabase.from('items_plan').insert(
      opcion.items.map((item) => ({
        opcion_id: opcionData.id,
        alimento_id: item.alimento_id || null,
        nombre_alimento: item.nombre_alimento,
        cantidad_gramos: item.cantidad_gramos,
        equivalencia_texto: item.equivalencia_texto || null,
        calorias: item.calorias,
        proteinas: item.proteinas,
        carbohidratos: item.carbohidratos,
        grasas: item.grasas,
        orden: item.orden,
      }))
    )

    if (itemsError) return { error: `Error al guardar alimentos: ${itemsError.message}` }
  }

  revalidatePath(`/dashboard/pacientes/${plan.paciente_id}`)
  return { id: planId }
}

export async function editarPlan(
  planId: string,
  plan: PlanInput
): Promise<{ error?: string }> {
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error: updateError } = await supabase
    .from('planes_nutricionales')
    .update({
      nombre: plan.nombre,
      objetivo_calorias: plan.objetivo_calorias,
      objetivo_proteinas_g: plan.objetivo_proteinas_g,
      objetivo_carbohidratos_g: plan.objetivo_carbohidratos_g,
      objetivo_grasas_g: plan.objetivo_grasas_g,
      consideraciones: plan.consideraciones || null,
      actualizado_en: new Date().toISOString(),
    })
    .eq('id', planId)

  if (updateError) return { error: `Error al actualizar: ${updateError.message}` }

  // Delete existing opciones (CASCADE removes items_plan automatically)
  const { error: deleteError } = await supabase
    .from('opciones_comida')
    .delete()
    .eq('plan_id', planId)

  if (deleteError) return { error: `Error al actualizar opciones: ${deleteError.message}` }

  // Re-insert opciones and items
  for (const opcion of plan.opciones) {
    if (opcion.items.length === 0) continue

    const { data: opcionData, error: opcionError } = await supabase
      .from('opciones_comida')
      .insert({
        plan_id: planId,
        nombre_comida: opcion.nombre_comida,
        orden: opcion.orden,
        numero_opcion: opcion.numero_opcion,
        tipo: opcion.tipo,
        fase_entrenamiento: opcion.fase_entrenamiento ?? null,
      })
      .select('id')
      .single()

    if (opcionError) return { error: `Error al guardar opción: ${opcionError.message}` }

    const { error: itemsError } = await supabase.from('items_plan').insert(
      opcion.items.map((item) => ({
        opcion_id: opcionData.id,
        alimento_id: item.alimento_id || null,
        nombre_alimento: item.nombre_alimento,
        cantidad_gramos: item.cantidad_gramos,
        equivalencia_texto: item.equivalencia_texto || null,
        calorias: item.calorias,
        proteinas: item.proteinas,
        carbohidratos: item.carbohidratos,
        grasas: item.grasas,
        orden: item.orden,
      }))
    )

    if (itemsError) return { error: `Error al guardar alimentos: ${itemsError.message}` }
  }

  revalidatePath(`/dashboard/pacientes/${plan.paciente_id}`)
  revalidatePath(`/dashboard/pacientes/${plan.paciente_id}/planes/${planId}`)
  redirect(`/dashboard/pacientes/${plan.paciente_id}/planes/${planId}`)
}

export async function cambiarEstadoPlan(
  planId: string,
  pacienteId: string,
  nuevoEstado: 'activo' | 'archivado'
): Promise<{ error?: string }> {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(list) { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) },
      },
    }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  if (nuevoEstado === 'activo') {
    const { error: archiveErr } = await supabase
      .from('planes_nutricionales')
      .update({ estado: 'archivado' })
      .eq('paciente_id', pacienteId)
      .eq('estado', 'activo')
      .neq('id', planId)
    if (archiveErr) return { error: `Error al archivar otros planes: ${archiveErr.message}` }
  }

  const { error } = await supabase
    .from('planes_nutricionales')
    .update({ estado: nuevoEstado })
    .eq('id', planId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  revalidatePath(`/dashboard/pacientes/${pacienteId}/planes/${planId}`)
  return {}
}
