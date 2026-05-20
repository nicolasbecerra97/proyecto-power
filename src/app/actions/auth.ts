'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function login(
  _prevState: { error: string } | null,
  formData: FormData
): Promise<{ error: string }> {
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  })

  if (error) {
    return { error: 'Email o contraseña incorrectos.' }
  }

  redirect('/dashboard')
}

export async function logout(): Promise<never> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}

export async function actualizarPerfil(
  formData: FormData
): Promise<{ error: string } | null> {
  const nombre = (formData.get('nombre') as string | null)?.trim() ?? ''
  if (!nombre) return { error: 'El nombre no puede estar vacío.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ data: { nombre } })
  if (error) return { error: 'No se pudo actualizar el nombre.' }

  revalidatePath('/dashboard', 'layout')
  return null
}
