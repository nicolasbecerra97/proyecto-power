/**
 * IMPORTAR CSV DE OPEN FOOD FACTS → SUPABASE v2
 * =============================================
 * USO:
 *   1. Renombrar el CSV descargado a: scripts/off-argentina.csv
 *   2. npx tsx --env-file=.env.local scripts/importar-csv-off.ts
 */

import { createClient } from '@supabase/supabase-js'
import { createReadStream } from 'fs'
import { createInterface } from 'readline'
import { join } from 'path'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// Columnas correctas del CSV
const COL_CODE    = 'code'
const COL_NOM_ES  = 'product_name_es'
const COL_NOM_EN  = 'product_name_en'
const COL_MARCA   = 'brands'
const COL_CATS    = 'categories_tags'
const COL_KCAL    = 'nutrition.input_sets.estimate.as_sold.100g.nutrients.energy-kcal.value'
const COL_PROT    = 'nutrition.input_sets.estimate.as_sold.100g.nutrients.proteins.value'
const COL_CARB    = 'nutrition.input_sets.estimate.as_sold.100g.nutrients.carbohydrates.value'
const COL_FAT     = 'nutrition.input_sets.estimate.as_sold.100g.nutrients.fat.value'
const COL_FIBRA   = 'nutrition.input_sets.estimate.as_sold.100g.nutrients.fiber.value'
const COL_SODIO   = 'nutrition.input_sets.estimate.as_sold.100g.nutrients.sodium.value'

function categoria(tags: string): string {
  const t = (tags || '').toLowerCase()
  if (t.includes('meat') || t.includes('chicken') || t.includes('fish') || t.includes('carne') || t.includes('pollo')) return 'carnes'
  if (t.includes('dairy') || t.includes('yogurt') || t.includes('cheese') || t.includes('milk') || t.includes('lacteo') || t.includes('queso') || t.includes('leche')) return 'lacteos'
  if (t.includes('egg') || t.includes('huevo')) return 'huevos'
  if (t.includes('pasta') || t.includes('cereal') || t.includes('rice') || t.includes('arroz') || t.includes('oat') || t.includes('avena') || t.includes('fideos')) return 'cereales'
  if (t.includes('legume') || t.includes('bean') || t.includes('lentil') || t.includes('legumbre')) return 'legumbres'
  if (t.includes('vegetable') || t.includes('verdura')) return 'verduras'
  if (t.includes('fruit') || t.includes('fruta')) return 'frutas'
  if (t.includes('bread') || t.includes('pan') || t.includes('biscuit') || t.includes('cracker') || t.includes('gallet')) return 'panificados'
  if (t.includes('oil') || t.includes('aceite')) return 'aceites'
  if (t.includes('beverage') || t.includes('drink') || t.includes('bebida')) return 'bebidas'
  if (t.includes('snack')) return 'snacks'
  return 'otros'
}

function num(v: string): number | null {
  if (!v?.trim()) return null
  const n = parseFloat(v.replace(',', '.'))
  return isNaN(n) ? null : Math.round(n * 100) / 100
}

async function importar() {
  const csvPath = join(process.cwd(), 'scripts', 'off-argentina.csv')
  console.log('═══════════════════════════════════════════════════')
  console.log('  PROYECTO POWER — Importar CSV Open Food Facts 🇦🇷')
  console.log('═══════════════════════════════════════════════════\n')

  const rl = createInterface({ input: createReadStream(csvPath, { encoding: 'utf-8' }), crlfDelay: Infinity })
  let headers: string[] = []
  let lote: any[] = []
  let procesados = 0, importados = 0, saltados = 0
  let primera = true

  const subir = async () => {
    if (!lote.length) return
    const { error } = await supabase.from('alimentos').upsert(lote, { onConflict: 'off_id', ignoreDuplicates: false })
    if (error) console.error('\n  ❌', error.message)
    else importados += lote.length
    lote = []
  }

  for await (const linea of rl) {
    if (primera) { headers = linea.split('\t'); primera = false; continue }
    if (!linea.trim()) continue

    const vals = linea.split('\t')
    const r: Record<string, string> = {}
    headers.forEach((h, i) => { r[h] = vals[i] || '' })
    procesados++

    const kcal = num(r[COL_KCAL])
    const prot = num(r[COL_PROT])
    const carb = num(r[COL_CARB])
    const fat  = num(r[COL_FAT])
    const nombre = (r[COL_NOM_ES] || r[COL_NOM_EN] || '').trim()

    if (!kcal || kcal <= 0 || prot === null || carb === null || fat === null || nombre.length < 2) {
      saltados++; continue
    }

    lote.push({
      nombre,
      marca:              r[COL_MARCA]?.split(',')[0]?.trim() || null,
      codigo_barras:      r[COL_CODE] || null,
      categoria:          categoria(r[COL_CATS] || ''),
      calorias_100g:      kcal,
      proteinas_100g:     prot,
      carbohidratos_100g: carb,
      grasas_100g:        fat,
      fibra_100g:         num(r[COL_FIBRA]),
      sodio_100g:         num(r[COL_SODIO]),
      fuente:             'open_food_facts',
      off_id:             r[COL_CODE] || null,
      verificado:         false,
      activo:             true,
    })

    if (lote.length >= 50) {
      await subir()
      process.stdout.write(`\r  Procesados: ${procesados} | Importados: ${importados} | Saltados: ${saltados}`)
    }
  }

  await subir()
  console.log(`\n\n═══════════════════════════════════════════════════`)
  console.log(`  IMPORTACIÓN COMPLETADA ✅`)
  console.log(`═══════════════════════════════════════════════════`)
  console.log(`  📦 Procesados: ${procesados.toLocaleString()}`)
  console.log(`  ✅ Importados: ${importados.toLocaleString()}`)
  console.log(`  ⏭  Saltados:  ${saltados.toLocaleString()}`)
  console.log(`  💾 Listo en Supabase → tabla alimentos\n`)
}

importar().catch(err => { console.error('Error fatal:', err.message); process.exit(1) })
