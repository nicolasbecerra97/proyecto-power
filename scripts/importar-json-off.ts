/**
 * IMPORTAR JSON PRE-PROCESADO → SUPABASE
 * =======================================
 * USO:
 *   1. Copiar off_argentina_procesado.json a scripts/
 *   2. npx tsx --env-file=.env.local scripts/importar-json-off.ts
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function importar() {
  const jsonPath = join(process.cwd(), 'scripts', 'off_argentina_procesado.json')
  const datos = JSON.parse(readFileSync(jsonPath, 'utf-8'))

  console.log('═══════════════════════════════════════════════════')
  console.log('  PROYECTO POWER — Importar alimentos 🇦🇷')
  console.log('═══════════════════════════════════════════════════')
  console.log(`  📦 Productos a importar: ${datos.length}\n`)

  let importados = 0
  const LOTE = 50

  for (let i = 0; i < datos.length; i += LOTE) {
    const lote = datos.slice(i, i + LOTE)
    const { error } = await supabase
      .from('alimentos')
      .upsert(lote, { onConflict: 'off_id', ignoreDuplicates: false })
    if (error) {
      console.error(`  ❌ Error en lote ${i}:`, error.message)
    } else {
      importados += lote.length
      process.stdout.write(`\r  Importados: ${importados}/${datos.length}`)
    }
  }

  console.log(`\n\n  ✅ Completado — ${importados} alimentos en Supabase\n`)
}

importar().catch(err => { console.error('Error:', err.message); process.exit(1) })
