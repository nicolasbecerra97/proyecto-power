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

export async function crearAlimento(
  _prevState: { error: string } | null,
  formData: FormData
): Promise<{ error: string }> {
  const supabase = await makeSupabase()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'El nombre es requerido.' }

  const { error } = await supabase.from('alimentos').insert({
    nombre,
    marca: (formData.get('marca') as string) || null,
    categoria: (formData.get('categoria') as string) || null,
    calorias_100g: toNum(formData, 'calorias_100g'),
    proteinas_100g: toNum(formData, 'proteinas_100g'),
    carbohidratos_100g: toNum(formData, 'carbohidratos_100g'),
    grasas_100g: toNum(formData, 'grasas_100g'),
    fibra_100g: toNum(formData, 'fibra_100g'),
    equivalencia_comun: (formData.get('equivalencia_comun') as string) || null,
    fuente: 'manual',
    verificado: true,
    activo: true,
  })

  if (error) return { error: `No se pudo guardar: ${error.message}` }

  revalidatePath('/dashboard/alimentos')
  redirect('/dashboard/alimentos')
}

export async function editarAlimento(
  id: string,
  formData: FormData
): Promise<{ error: string } | null> {
  const supabase = await makeSupabase()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'El nombre es requerido.' }

  const { error } = await supabase
    .from('alimentos')
    .update({
      nombre,
      marca: (formData.get('marca') as string) || null,
      categoria: (formData.get('categoria') as string) || null,
      calorias_100g: toNum(formData, 'calorias_100g'),
      proteinas_100g: toNum(formData, 'proteinas_100g'),
      carbohidratos_100g: toNum(formData, 'carbohidratos_100g'),
      grasas_100g: toNum(formData, 'grasas_100g'),
      fibra_100g: toNum(formData, 'fibra_100g'),
      equivalencia_comun: (formData.get('equivalencia_comun') as string) || null,
    })
    .eq('id', id)

  if (error) return { error: `No se pudo actualizar: ${error.message}` }

  revalidatePath('/dashboard/alimentos')
  return null
}

export async function toggleActivo(
  id: string,
  activo: boolean
): Promise<{ error?: string }> {
  const supabase = await makeSupabase()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado.' }

  const { error } = await supabase
    .from('alimentos')
    .update({ activo })
    .eq('id', id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/alimentos')
  return {}
}
