'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

async function makeSupabase() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        },
      },
    }
  )
}

export type Competencia = {
  id: string
  paciente_id: string
  torneo: string
  fecha_pesaje: string
  categoria_peso: number
  estado: 'activa' | 'completada' | 'cancelada'
  notas: string | null
  activo: boolean
}

export async function crearCompetencia(
  pacienteId: string,
  formData: FormData
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const torneo = (formData.get('torneo') as string).trim()
  const fechaPesaje = (formData.get('fecha_pesaje') as string).trim()
  const categoriaRaw = formData.get('categoria_peso') as string
  const notas = (formData.get('notas') as string || '').trim() || null

  if (!torneo) return { error: 'El nombre del torneo es requerido.' }
  if (!fechaPesaje) return { error: 'La fecha de pesaje es requerida.' }
  if (!categoriaRaw || isNaN(Number(categoriaRaw))) return { error: 'La categoría de peso es requerida.' }
  const categoria_peso = Number(categoriaRaw)

  // Archive any current active competition
  await supabase
    .from('competencias')
    .update({ estado: 'completada' })
    .eq('paciente_id', pacienteId)
    .eq('estado', 'activa')
    .eq('activo', true)

  const { error } = await supabase
    .from('competencias')
    .insert({ paciente_id: pacienteId, torneo, fecha_pesaje: fechaPesaje, categoria_peso, estado: 'activa', notas, activo: true })

  if (error) return { error: `No se pudo guardar: ${error.message}` }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  revalidatePath('/dashboard')
  return {}
}

export async function cancelarCompetencia(
  competenciaId: string,
  pacienteId: string
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('competencias')
    .update({ estado: 'cancelada' })
    .eq('id', competenciaId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  revalidatePath('/dashboard')
  return {}
}

export async function archivarCompetencia(
  competenciaId: string,
  pacienteId: string
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('competencias')
    .update({ activo: false })
    .eq('id', competenciaId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return {}
}

export async function restaurarCompetencia(
  competenciaId: string,
  pacienteId: string
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('competencias')
    .update({ activo: true })
    .eq('id', competenciaId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return {}
}

export async function toggleEsCompetidor(
  pacienteId: string,
  esCompetidor: boolean
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('pacientes')
    .update({ es_competidor: esCompetidor })
    .eq('id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  revalidatePath('/dashboard/pacientes')
  return {}
}
