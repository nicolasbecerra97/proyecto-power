/**
 * IMPORTAR ALIMENTOS ARGENTINOS — Open Food Facts v2
 * ===================================================
 * Usa endpoint estable por país en lugar de la API de búsqueda.
 *
 * USO:
 *   npx tsx --env-file=.env.local scripts/importar-off-argentina.ts
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const ESPERA_MS    = 800
const PAGINA_SIZE  = 100

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

interface ProductoOFF {
  id: string
  product_name?: string
  product_name_es?: string
  brands?: string
  code?: string
  categories_tags?: string[]
  nutriments?: {
    'energy-kcal_100g'?: number
    proteins_100g?: number
    carbohydrates_100g?: number
    fat_100g?: number
    fiber_100g?: number
    sodium_100g?: number
  }
}

const esperar = (ms: number) => new Promise(r => setTimeout(r, ms))

function extraerNombre(p: ProductoOFF): string | null {
  const nombre = p.product_name_es || p.product_name
  if (!nombre || nombre.trim().length < 2) return null
  return nombre.trim()
}

function tieneNutrimentosCompletos(p: ProductoOFF): boolean {
  const n = p.nutriments
  if (!n) return false
  return (
    n['energy-kcal_100g'] != null && n['energy-kcal_100g'] > 0 &&
    n.proteins_100g       != null &&
    n.carbohydrates_100g  != null &&
    n.fat_100g            != null
  )
}

function normalizarCategoria(tags?: string[]): string {
  if (!tags || tags.length === 0) return 'otros'
  const mapa: Record<string, string> = {
    'meat': 'carnes', 'chicken': 'carnes', 'fish': 'carnes',
    'dairy': 'lacteos', 'yogurt': 'lacteos', 'cheese': 'lacteos', 'milk': 'lacteos',
    'egg': 'huevos',
    'cereal': 'cereales', 'rice': 'cereales', 'pasta': 'cereales', 'oat': 'cereales',
    'legume': 'legumbres', 'bean': 'legumbres', 'lentil': 'legumbres',
    'vegetable': 'verduras', 'fruit': 'frutas',
    'bread': 'panificados', 'biscuit': 'panificados', 'cracker': 'panificados',
    'oil': 'aceites',
    'beverage': 'bebidas', 'drink': 'bebidas',
    'snack': 'snacks',
  }
  for (const tag of tags) {
    const clave = tag.replace(/^[a-z]{2}:/, '').toLowerCase()
    for (const [patron, categoria] of Object.entries(mapa)) {
      if (clave.includes(patron)) return categoria
    }
  }
  return 'otros'
}

async function fetchPagina(pagina: number): Promise<{ productos: ProductoOFF[], count: number }> {
  const url = `https://world.openfoodfacts.org/country/argentina/${pagina}.json`
  const res = await fetch(url, {
    headers: { 'User-Agent': 'ProyectoPowerNutricion/1.0' },
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) throw new Error(`Error HTTP ${res.status} en página ${pagina}`)
  const data = await res.json()
  return { productos: data.products || [], count: data.count || 0 }
}

async function procesarProductos(productos: ProductoOFF[]) {
  const filas = productos
    .map(p => {
      const nombre = extraerNombre(p)
      if (!nombre || !tieneNutrimentosCompletos(p)) return null
      const n = p.nutriments!
      return {
        nombre,
        marca:              p.brands?.split(',')[0]?.trim() || null,
        codigo_barras:      p.code || null,
        categoria:          normalizarCategoria(p.categories_tags),
        calorias_100g:      Math.round((n['energy-kcal_100g'] || 0) * 100) / 100,
        proteinas_100g:     Math.round((n.proteins_100g       || 0) * 100) / 100,
        carbohidratos_100g: Math.round((n.carbohydrates_100g  || 0) * 100) / 100,
        grasas_100g:        Math.round((n.fat_100g            || 0) * 100) / 100,
        fibra_100g:         n.fiber_100g  != null ? Math.round(n.fiber_100g  * 100) / 100 : null,
        sodio_100g:         n.sodium_100g != null ? Math.round(n.sodium_100g * 100) / 100 : null,
        fuente:             'open_food_facts',
        off_id:             p.id,
        verificado:         false,
        activo:             true,
      }
    })
    .filter(Boolean)

  if (filas.length > 0) {
    const { error } = await supabase
      .from('alimentos')
      .upsert(filas as any[], { onConflict: 'off_id', ignoreDuplicates: false })
    if (error) console.error(`  ❌ Error al insertar:`, error.message)
  }

  return { importados: filas.length, saltados: productos.length - filas.length }
}

async function importar() {
  console.log('═══════════════════════════════════════════════════')
  console.log('  PROYECTO POWER — Importación Open Food Facts 🇦🇷')
  console.log('═══════════════════════════════════════════════════\n')

  console.log('Conectando con Open Food Facts...')
  const primera = await fetchPagina(1)
  const totalProductos = primera.count
  const totalPaginas   = Math.ceil(totalProductos / PAGINA_SIZE)

  console.log(`📦 Productos argentinos encontrados: ${totalProductos.toLocaleString()}`)
  console.log(`📄 Páginas a procesar: ${totalPaginas}\n`)

  let totalImportados = 0
  let totalSaltados   = 0

  const r1 = await procesarProductos(primera.productos)
  totalImportados += r1.importados
  totalSaltados   += r1.saltados
  console.log(`  Página 1/${totalPaginas} — importados: ${totalImportados} | saltados: ${totalSaltados}`)

  for (let pagina = 2; pagina <= totalPaginas; pagina++) {
    await esperar(ESPERA_MS)
    try {
      const { productos } = await fetchPagina(pagina)
      if (productos.length === 0) break
      const r = await procesarProductos(productos)
      totalImportados += r.importados
      totalSaltados   += r.saltados
      const pct = Math.round((pagina / totalPaginas) * 100)
      console.log(`  Página ${pagina}/${totalPaginas} (${pct}%) — importados: ${totalImportados} | saltados: ${totalSaltados}`)
    } catch (err: any) {
      console.error(`  ⚠️  Página ${pagina} falló: ${err.message} — reintentando en 3s...`)
      await esperar(3000)
      pagina--
    }
  }

  console.log('\n═══════════════════════════════════════════════════')
  console.log('  IMPORTACIÓN COMPLETADA ✅')
  console.log('═══════════════════════════════════════════════════')
  console.log(`  ✅ Alimentos importados:   ${totalImportados.toLocaleString()}`)
  console.log(`  ⏭  Saltados (incompletos): ${totalSaltados.toLocaleString()}`)
  console.log(`  💾 Listo en Supabase → tabla alimentos\n`)
}

importar().catch((err) => {
  console.error('Error fatal:', err.message)
  process.exit(1)
})