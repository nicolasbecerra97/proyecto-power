import { createClient } from '@/lib/supabase/server'
import { type RegistroAntropometria } from '@/app/actions/antropometria'
import AntropometriaForm from './AntropometriaForm'
import AntropometriaTabla from './AntropometriaTabla'

export default async function AntropometriaSection({
  pacienteId,
}: {
  pacienteId: string
}) {
  const supabase = await createClient()

  const { data: registros } = await supabase
    .from('registros_antropometria')
    .select('*')
    .eq('paciente_id', pacienteId)
    .eq('activo', true)
    .order('numero_medicion', { ascending: false })
    .returns<RegistroAntropometria[]>()

  const list = registros ?? []
  const maxNumero = list.length > 0 ? Math.max(...list.map((r) => r.numero_medicion)) : -1
  const nextNumero = maxNumero + 1

  return (
    <>
      {/* Form */}
      <div className="px-6 py-5 border-b border-gray-50">
        <AntropometriaForm pacienteId={pacienteId} nextNumero={nextNumero} />
      </div>

      {/* Table */}
      <AntropometriaTabla initialRegistros={list} pacienteId={pacienteId} />
    </>
  )
}
