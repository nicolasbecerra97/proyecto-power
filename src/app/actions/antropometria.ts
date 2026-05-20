'use server'

import { revalidatePath } from 'next/cache'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// ─── Types ────────────────────────────────────────────────────────────────────

export type RegistroAntropometria = {
  id: string
  paciente_id: string
  fecha: string
  numero_medicion: number
  peso_kg: number | null
  talla_cm: number | null
  talla_sentado_cm: number | null
  masa_adiposa_pct: number | null
  masa_adiposa_kg: number | null
  masa_muscular_pct: number | null
  masa_muscular_kg: number | null
  masa_osea_pct: number | null
  masa_osea_kg: number | null
  masa_residual_pct: number | null
  masa_residual_kg: number | null
  masa_piel_pct: number | null
  masa_piel_kg: number | null
  perimetro_cintura_cm: number | null
  perimetro_cadera_cm: number | null
  perimetro_brazo_relajado_cm: number | null
  perimetro_brazo_contraido_cm: number | null
  perimetro_muslo_cm: number | null
  perimetro_pantorrilla_cm: number | null
  suma_6_pliegues_mm: number | null
  indice_cintura_cadera: number | null
  notas: string | null
  activo: boolean
  creado_en: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function makeSupabase() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(list) { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) },
      },
    }
  )
}

function toNum(fd: FormData, key: string): number | null {
  const v = (fd.get(key) as string | null)?.trim()
  if (!v) return null
  const n = Number(v)
  return isNaN(n) ? null : n
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export async function registrarAntropometria(
  pacienteId: string,
  nextNumero: number,
  formData: FormData
): Promise<{ error: string } | null> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const fechaRaw = (formData.get('fecha') as string).trim()
  if (!fechaRaw) return { error: 'La fecha es requerida.' }

  const fechaDate = new Date(fechaRaw + 'T12:00:00')
  if (isNaN(fechaDate.getTime())) return { error: 'Fecha inválida.' }
  const fecha =
    fechaDate.getFullYear() + '-' +
    String(fechaDate.getMonth() + 1).padStart(2, '0') + '-' +
    String(fechaDate.getDate()).padStart(2, '0')

  const { error } = await supabase.from('registros_antropometria').insert({
    paciente_id: pacienteId,
    fecha,
    numero_medicion: nextNumero,
    peso_kg: toNum(formData, 'peso_kg'),
    talla_cm: toNum(formData, 'talla_cm'),
    talla_sentado_cm: toNum(formData, 'talla_sentado_cm'),
    masa_adiposa_pct: toNum(formData, 'masa_adiposa_pct'),
    masa_adiposa_kg: toNum(formData, 'masa_adiposa_kg'),
    masa_muscular_pct: toNum(formData, 'masa_muscular_pct'),
    masa_muscular_kg: toNum(formData, 'masa_muscular_kg'),
    masa_osea_pct: toNum(formData, 'masa_osea_pct'),
    masa_osea_kg: toNum(formData, 'masa_osea_kg'),
    masa_residual_pct: toNum(formData, 'masa_residual_pct'),
    masa_residual_kg: toNum(formData, 'masa_residual_kg'),
    masa_piel_pct: toNum(formData, 'masa_piel_pct'),
    masa_piel_kg: toNum(formData, 'masa_piel_kg'),
    perimetro_cintura_cm: toNum(formData, 'perimetro_cintura_cm'),
    perimetro_cadera_cm: toNum(formData, 'perimetro_cadera_cm'),
    perimetro_brazo_relajado_cm: toNum(formData, 'perimetro_brazo_relajado_cm'),
    perimetro_brazo_contraido_cm: toNum(formData, 'perimetro_brazo_contraido_cm'),
    perimetro_muslo_cm: toNum(formData, 'perimetro_muslo_cm'),
    perimetro_pantorrilla_cm: toNum(formData, 'perimetro_pantorrilla_cm'),
    suma_6_pliegues_mm: toNum(formData, 'suma_6_pliegues_mm'),
    indice_cintura_cadera: toNum(formData, 'indice_cintura_cadera'),
    notas: (formData.get('notas') as string)?.trim() || null,
    activo: true,
  })

  if (error) return { error: `No se pudo guardar la medición: ${error.message}` }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return null
}

export async function editarAntropometria(
  pacienteId: string,
  registroId: string,
  formData: FormData
): Promise<{ error: string } | null> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const fechaRaw = (formData.get('fecha') as string).trim()
  if (!fechaRaw) return { error: 'La fecha es requerida.' }

  const fechaDate = new Date(fechaRaw + 'T12:00:00')
  if (isNaN(fechaDate.getTime())) return { error: 'Fecha inválida.' }
  const fecha =
    fechaDate.getFullYear() + '-' +
    String(fechaDate.getMonth() + 1).padStart(2, '0') + '-' +
    String(fechaDate.getDate()).padStart(2, '0')

  const { error } = await supabase
    .from('registros_antropometria')
    .update({
      fecha,
      peso_kg:                     toNum(formData, 'peso_kg'),
      talla_cm:                    toNum(formData, 'talla_cm'),
      talla_sentado_cm:            toNum(formData, 'talla_sentado_cm'),
      masa_adiposa_pct:            toNum(formData, 'masa_adiposa_pct'),
      masa_adiposa_kg:             toNum(formData, 'masa_adiposa_kg'),
      masa_muscular_pct:           toNum(formData, 'masa_muscular_pct'),
      masa_muscular_kg:            toNum(formData, 'masa_muscular_kg'),
      masa_osea_pct:               toNum(formData, 'masa_osea_pct'),
      masa_osea_kg:                toNum(formData, 'masa_osea_kg'),
      masa_residual_pct:           toNum(formData, 'masa_residual_pct'),
      masa_residual_kg:            toNum(formData, 'masa_residual_kg'),
      masa_piel_pct:               toNum(formData, 'masa_piel_pct'),
      masa_piel_kg:                toNum(formData, 'masa_piel_kg'),
      perimetro_cintura_cm:        toNum(formData, 'perimetro_cintura_cm'),
      perimetro_cadera_cm:         toNum(formData, 'perimetro_cadera_cm'),
      perimetro_brazo_relajado_cm: toNum(formData, 'perimetro_brazo_relajado_cm'),
      perimetro_brazo_contraido_cm:toNum(formData, 'perimetro_brazo_contraido_cm'),
      perimetro_muslo_cm:          toNum(formData, 'perimetro_muslo_cm'),
      perimetro_pantorrilla_cm:    toNum(formData, 'perimetro_pantorrilla_cm'),
      suma_6_pliegues_mm:          toNum(formData, 'suma_6_pliegues_mm'),
      indice_cintura_cadera:       toNum(formData, 'indice_cintura_cadera'),
      notas: (formData.get('notas') as string)?.trim() || null,
    })
    .eq('id', registroId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: `No se pudo actualizar la medición: ${error.message}` }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return null
}

export async function desactivarAntropometria(
  pacienteId: string,
  registroId: string
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('registros_antropometria')
    .update({ activo: false })
    .eq('id', registroId)
    .eq('paciente_id', pacienteId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/pacientes/${pacienteId}`)
  return {}
}
