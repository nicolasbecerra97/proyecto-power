'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

async function makeSupabase() {
  const cookieStore = await cookies()
  return createServerClient(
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
}

function toNum(formData: FormData, key: string) {
  const v = formData.get(key) as string
  return v ? Number(v) : null
}

export async function crearPaciente(
  _prevState: { error: string } | null,
  formData: FormData
): Promise<{ error: string }> {
  const supabase = await makeSupabase()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'El nombre es requerido.' }

  const es_competidor = formData.get('es_competidor') === 'on'

  if (es_competidor) {
    const torneo = (formData.get('torneo') as string || '').trim()
    const fecha_pesaje = (formData.get('fecha_pesaje') as string || '').trim()
    const categoriaRaw = formData.get('categoria_peso') as string
    if (!torneo) return { error: 'El nombre del torneo es requerido.' }
    if (!fecha_pesaje) return { error: 'La fecha de pesaje es requerida.' }
    if (!categoriaRaw || isNaN(Number(categoriaRaw))) return { error: 'La categoría de peso es requerida.' }
  }

  const { data, error } = await supabase
    .from('pacientes')
    .insert({
      nombre,
      email: (formData.get('email') as string) || null,
      telefono: (formData.get('telefono') as string) || null,
      fecha_nacimiento: (formData.get('fecha_nacimiento') as string) || null,
      talla_cm: toNum(formData, 'talla_cm'),
      objetivo: (formData.get('objetivo') as string) || null,
      objetivo_especifico: (formData.get('objetivo_especifico') as string) || null,
      dias_entrenamiento: toNum(formData, 'dias_entrenamiento'),
      horario_entrenamiento: (formData.get('horario_entrenamiento') as string) || null,
      notas: (formData.get('notas') as string) || null,
      estado: 'activo',
      es_competidor,
    })
    .select('id')
    .single()

  if (error) return { error: `No se pudo guardar el paciente: ${error.message}` }

  if (es_competidor) {
    const torneo = (formData.get('torneo') as string).trim()
    const fecha_pesaje = (formData.get('fecha_pesaje') as string).trim()
    const categoria_peso = Number(formData.get('categoria_peso'))
    const comp_notas = (formData.get('comp_notas') as string || '').trim() || null

    await supabase.from('competencias').insert({
      paciente_id: data.id,
      torneo,
      fecha_pesaje,
      categoria_peso,
      estado: 'activa',
      notas: comp_notas,
      activo: true,
    })
  }

  revalidatePath('/dashboard/pacientes')
  revalidatePath('/dashboard')
  redirect(`/dashboard/pacientes/${data.id}`)
}

export async function editarPaciente(
  id: string,
  formData: FormData
): Promise<{ error: string } | null> {
  const supabase = await makeSupabase()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'El nombre es requerido.' }

  const { error } = await supabase
    .from('pacientes')
    .update({
      nombre,
      email: (formData.get('email') as string) || null,
      telefono: (formData.get('telefono') as string) || null,
      fecha_nacimiento: (formData.get('fecha_nacimiento') as string) || null,
      talla_cm: toNum(formData, 'talla_cm'),
      objetivo: (formData.get('objetivo') as string) || null,
      objetivo_especifico: (formData.get('objetivo_especifico') as string) || null,
      dias_entrenamiento: toNum(formData, 'dias_entrenamiento'),
      horario_entrenamiento: (formData.get('horario_entrenamiento') as string) || null,
      notas: (formData.get('notas') as string) || null,
      es_competidor: formData.get('es_competidor') === 'on',
    })
    .eq('id', id)

  if (error) return { error: `No se pudo actualizar el paciente: ${error.message}` }

  revalidatePath('/dashboard/pacientes')
  revalidatePath(`/dashboard/pacientes/${id}`)
  return null
}

export async function registrarPeso(
  pacienteId: string,
  formData: FormData
): Promise<{ error: string; yaExiste?: boolean; registroExistente?: { id: string; peso_kg: number; fecha: string } | null } | null> {
  const supabase = await makeSupabase()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const fechaRaw = (formData.get('fecha') as string).trim()
  const pesoRaw = (formData.get('peso_kg') as string).trim()
  if (!fechaRaw) return { error: 'La fecha es requerida.' }
  if (!pesoRaw || isNaN(Number(pesoRaw))) return { error: 'El peso debe ser un número válido.' }
  const peso_kg = Number(pesoRaw)
  if (peso_kg <= 0 || peso_kg > 500) return { error: 'Ingresá un peso válido.' }

  // Normalize to strict YYYY-MM-DD — strips any time/timezone component
  const fechaDate = new Date(fechaRaw + 'T12:00:00')
  if (isNaN(fechaDate.getTime())) return { error: 'La fecha no es válida.' }
  const fecha =
    fechaDate.getFullYear() +
    '-' +
    String(fechaDate.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(fechaDate.getDate()).padStart(2, '0')

  const dia_semana = (formData.get('dia_semana') as string) || null
  const notas = (formData.get('notas') as string).trim() || null

  // Pre-check: does an active record already exist for this patient on this date?
  // Use a day-range query instead of fecha::date cast — works for both DATE and TIMESTAMPTZ columns.
  const nextDayDate = new Date(fecha + 'T12:00:00')
  nextDayDate.setDate(nextDayDate.getDate() + 1)
  const nextDay =
    nextDayDate.getFullYear() +
    '-' +
    String(nextDayDate.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(nextDayDate.getDate()).padStart(2, '0')

  async function buscarExistente() {
    const { data } = await supabase
      .from('registros_peso')
      .select('id, peso_kg')
      .eq('paciente_id', pacienteId)
      .eq('activo', true)
      .gte('fecha', fecha)
      .lt('fecha', nextDay)
      .maybeSingle()
    return data
  }

  const existing = await buscarExistente()

  if (existing) {
    return {
      error: '',
      yaExiste: true,
      registroExistente: {
        id: existing.id as string,
        peso_kg: existing.peso_kg as number,
        fecha,
      },
    }
  }

  const { error } = await supabase.from('registros_peso').insert({
    paciente_id: pacienteId,
    fecha,
    peso_kg,
    dia_semana,
    notas,
  })

  if (error) {
    if (error.code === '23505') {
      // INSERT was blocked by the unique index — fetch the conflicting row so
      // the client can offer the "update existing" confirmation.
      const fallback = await buscarExistente()
      return {
        error: '',
        yaExiste: true,
        registroExistente: fallback
          ? { id: fallback.id as string, peso_kg: fallback.peso_kg as number, fecha }
          : null,
      }
    }
    return { error: `No se pudo guardar el registro: ${error.message}` }
  }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return null
}

export async function actualizarPeso(
  pacienteId: string,
  registroId: string,
  peso_kg: number,
  dia_semana: string | null,
  notas: string | null
): Promise<{ error: string } | null> {
  const supabase = await makeSupabase()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('registros_peso')
    .update({ peso_kg, dia_semana, notas, activo: true })
    .eq('id', registroId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: `No se pudo actualizar el registro: ${error.message}` }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return null
}

export async function desactivarRegistroPeso(
  pacienteId: string,
  registroId: string
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('registros_peso')
    .update({ activo: false })
    .eq('id', registroId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return {}
}

export async function toggleEstadoPaciente(
  id: string,
  estado: 'activo' | 'inactivo'
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('pacientes')
    .update({ estado })
    .eq('id', id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/pacientes')
  revalidatePath(`/dashboard/pacientes/${id}`)
  return {}
}
