import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  Svg,
  Rect,
} from '@react-pdf/renderer'
import type { OpcionConItems, ItemPlanDB, PlanDB } from './PlanView'

// ─── Types ────────────────────────────────────────────────────────────────────

export type PlanPDFData = {
  pacienteNombre: string
  pacienteObjetivoEspecifico: string | null
  plan: Pick<
    PlanDB,
    | 'nombre'
    | 'objetivo_calorias'
    | 'objetivo_proteinas_g'
    | 'objetivo_carbohidratos_g'
    | 'objetivo_grasas_g'
    | 'consideraciones'
    | 'creado_en'
  >
  comidasData: Array<{ nombre: string; opciones: OpcionConItems[] }>
  entr: { pre: OpcionConItems[]; intra: OpcionConItems[]; post: OpcionConItems[] }
  logoBase64: string
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const C = {
  primary: '#0F6E56',
  primaryLight: '#E1F5EE',
  tableBg: '#F4FAF7',
  tableAlt: '#FAFCFB',
  border: '#C0E8D5',
  footerBg: '#085041',
  textDark: '#1A1A1A',
  textMid: '#3D3D3D',
  textGray: '#6B7280',
  white: '#FFFFFF',
  // Macro colors
  kcalColor: '#E67E22',
  protColor: '#2980B9',
  carbColor: '#27AE60',
  grasColor: '#8E44AD',
}

const HEADER_H = 54
const FOOTER_H = 36

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: C.textDark,
    paddingTop: HEADER_H + 12,
    paddingBottom: FOOTER_H + 12,
    paddingHorizontal: 24,
    backgroundColor: C.white,
  },

  // ── Fixed header ──
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_H,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  headerInfo: {
    flex: 1,
  },
  headerLabel: {
    fontSize: 7,
    color: 'rgba(255,255,255,0.65)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  headerName: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: C.white,
  },
  headerLogo: {
    width: 70,
    height: 45,
    objectFit: 'contain',
  },

  // ── Fixed footer ──
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: FOOTER_H,
    backgroundColor: C.footerBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  footerLogo: {
    width: 35,
    height: 22,
    objectFit: 'contain',
    marginRight: 10,
  },
  footerText: {
    flex: 1,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 7,
  },
  footerRight: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 7,
  },

  // ── Metadata bar ──
  metaBar: {
    backgroundColor: C.primaryLight,
    borderRadius: 6,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  metaObjBlock: {
    flex: 2,
    paddingRight: 14,
    borderRightWidth: 1,
    borderRightColor: C.border,
    borderRightStyle: 'solid',
    marginRight: 14,
    justifyContent: 'center',
  },
  metaObjLabel: {
    fontSize: 6.5,
    color: C.textGray,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  metaObjValue: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: C.primary,
    lineHeight: 1.3,
  },
  metaMacros: {
    flex: 3,
    flexDirection: 'row',
  },
  macroCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  macroLabel: {
    fontSize: 6.5,
    color: C.textGray,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  macroValue: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: C.textDark,
  },
  macroUnit: {
    fontSize: 6.5,
    color: C.textGray,
    marginBottom: 4,
  },
  macroTrack: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  macroFill: {
    height: 4,
    borderRadius: 2,
  },

  // ── Section title ──
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    marginTop: 2,
  },
  sectionBar: {
    width: 3,
    height: 11,
    backgroundColor: C.primary,
    borderRadius: 2,
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionBadge: {
    fontSize: 6.5,
    color: '#1D4ED8',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 7,
  },

  // ── Options columns ──
  optionsContainer: {
    flexDirection: 'row',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.border,
    borderStyle: 'solid',
  },
  optionCol: {
    flex: 1,
    padding: 8,
  },
  optionColBorder: {
    borderRightWidth: 1,
    borderRightColor: C.border,
    borderRightStyle: 'solid',
  },
  optionHeader: {
    backgroundColor: C.tableBg,
    marginHorizontal: -8,
    marginTop: -8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    borderBottomStyle: 'solid',
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // ── Food items ──
  foodItem: {
    paddingVertical: 4,
  },
  foodItemLast: {
    paddingVertical: 4,
  },
  foodSeparator: {
    height: 0.5,
    backgroundColor: '#E8F5EE',
    marginHorizontal: 4,
  },
  foodName: {
    fontSize: 8.5,
    color: C.textDark,
    lineHeight: 1.3,
  },
  foodDetail: {
    fontSize: 7.5,
    color: C.primary,
    marginTop: 1.5,
    lineHeight: 1.3,
  },
  foodLibre: {
    fontSize: 8,
    color: '#555555',
    fontFamily: 'Helvetica-Oblique',
    lineHeight: 1.3,
  },

  // ── Entrenamiento page ──
  entrGrid: {
    flexDirection: 'row',
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    borderStyle: 'solid',
  },
  entrCol: {
    flex: 1,
    padding: 10,
  },
  entrColBorder: {
    borderRightWidth: 1,
    borderRightColor: C.border,
    borderRightStyle: 'solid',
  },
  entrColTitle: {
    backgroundColor: C.tableBg,
    marginHorizontal: -10,
    marginTop: -10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    borderBottomStyle: 'solid',
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  opcionSubHeader: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: C.textGray,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 5,
    marginTop: 8,
  },

  // ── Consideraciones ──
  considPageTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: C.border,
    borderBottomStyle: 'solid',
  },
  considBlock: {
    backgroundColor: C.tableBg,
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
    borderLeftStyle: 'solid',
    paddingLeft: 10,
    paddingTop: 8,
    paddingRight: 10,
    paddingBottom: 8,
    marginBottom: 8,
    borderRadius: 3,
  },
  considBlockTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 5,
  },
  considBlockBody: {
    fontSize: 8.5,
    color: C.textMid,
    lineHeight: 1.55,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 3,
  },
  bulletDot: {
    fontSize: 9,
    color: C.primary,
    marginRight: 5,
    marginLeft: 6,
    lineHeight: 1.4,
  },
  bulletText: {
    flex: 1,
    fontSize: 8.5,
    color: C.textMid,
    lineHeight: 1.5,
  },
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sortedItems(items: ItemPlanDB[]) {
  return [...items].sort((a, b) => a.orden - b.orden)
}

// Replace characters outside Latin-1 that Helvetica can't render
function sanitizePdf(text: string): string {
  return text
    .replace(/≈/g, '~')
    .replace(/[^ -ÿ]/g, '?')
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

// ─── BlockBody ────────────────────────────────────────────────────────────────

function BlockBody({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, i) => {
        const isBullet = /^[-•*]\s+/.test(line.trim())
        if (isBullet) {
          const text = line.replace(/^[-•*]\s+/, '').trim()
          return (
            <View key={i} style={s.bulletRow}>
              <Text style={s.bulletDot}>•</Text>
              <Text style={s.bulletText}>{text}</Text>
            </View>
          )
        }
        return (
          <Text key={i} style={[s.considBlockBody, { marginBottom: i < lines.length - 1 ? 2 : 0 }]}>
            {line}
          </Text>
        )
      })}
    </>
  )
}

// ─── PageHeader ───────────────────────────────────────────────────────────────

function PageHeader({ data }: { data: PlanPDFData }) {
  return (
    <View fixed style={s.header}>
      <View style={s.headerInfo}>
        <Text style={s.headerLabel}>Plan nutricional</Text>
        <Text style={s.headerName}>{data.pacienteNombre}</Text>
      </View>
      {data.logoBase64 ? (
        <Image src={data.logoBase64} style={s.headerLogo} />
      ) : null}
    </View>
  )
}

// ─── PageFooter ───────────────────────────────────────────────────────────────

function PageFooter({ data }: { data: PlanPDFData }) {
  return (
    <View fixed style={s.footer}>
      {data.logoBase64 ? (
        <Image src={data.logoBase64} style={s.footerLogo} />
      ) : null}
      <Text style={s.footerText}>
        Gino Burone — Asesoramiento nutricional — Antropometría ISAK II
      </Text>
      <Text style={s.footerRight}>Tel: 1155046799 — @ginonutricion</Text>
    </View>
  )
}

// ─── MacroBar ─────────────────────────────────────────────────────────────────

function MacroBar({
  label,
  value,
  unit,
  color,
}: {
  label: string
  value: number | null
  unit: string
  color: string
}) {
  if (value == null) return null
  return (
    <View style={s.macroCol}>
      <Text style={s.macroLabel}>{label}</Text>
      <Text style={[s.macroValue, { color }]}>{value}</Text>
      <Text style={s.macroUnit}>{unit}</Text>
      <Svg width="100%" height={5} viewBox="0 0 100 5">
        <Rect x={0} y={0} width={100} height={5} fill="rgba(0,0,0,0.10)" rx={2} ry={2} />
        <Rect x={0} y={0} width={75} height={5} fill={color} rx={2} ry={2} />
      </Svg>
    </View>
  )
}

// ─── MetadataBar ──────────────────────────────────────────────────────────────

function MetadataBar({ data }: { data: PlanPDFData }) {
  const { plan, pacienteObjetivoEspecifico } = data
  const hasMacros =
    plan.objetivo_calorias ||
    plan.objetivo_proteinas_g ||
    plan.objetivo_carbohidratos_g ||
    plan.objetivo_grasas_g

  if (!pacienteObjetivoEspecifico && !hasMacros) return null

  return (
    <View style={s.metaBar}>
      {pacienteObjetivoEspecifico ? (
        <View style={s.metaObjBlock}>
          <Text style={s.metaObjLabel}>Objetivo</Text>
          <Text style={s.metaObjValue}>{pacienteObjetivoEspecifico}</Text>
          <Text style={[s.metaObjLabel, { marginTop: 6 }]}>
            {formatDate(plan.creado_en)}
          </Text>
        </View>
      ) : null}
      {hasMacros ? (
        <View style={s.metaMacros}>
          <MacroBar label="Calorías" value={plan.objetivo_calorias} unit="kcal" color={C.kcalColor} />
          <MacroBar label="Proteínas" value={plan.objetivo_proteinas_g} unit="g" color={C.protColor} />
          <MacroBar label="Carbohidratos" value={plan.objetivo_carbohidratos_g} unit="g" color={C.carbColor} />
          <MacroBar label="Grasas" value={plan.objetivo_grasas_g} unit="g" color={C.grasColor} />
        </View>
      ) : null}
    </View>
  )
}

// ─── FoodItems ────────────────────────────────────────────────────────────────

function FoodItems({ items }: { items: ItemPlanDB[] }) {
  const sorted = sortedItems(items)
  if (sorted.length === 0) {
    return (
      <Text style={{ fontSize: 7.5, color: C.textGray, fontFamily: 'Helvetica-Oblique' }}>
        Sin alimentos
      </Text>
    )
  }
  return (
    <>
      {sorted.map((item, idx) => {
        const isLibre = item.alimento_id === null
        const isLast = idx === sorted.length - 1
        return (
          <View key={item.id}>
            <View style={s.foodItem}>
              {isLibre ? (
                <Text style={s.foodLibre}>
                  {sanitizePdf(item.nombre_alimento)}
                </Text>
              ) : (
                <>
                  <Text style={s.foodName}>{sanitizePdf(item.nombre_alimento)}</Text>
                  <Text style={s.foodDetail}>
                    {Number(item.cantidad_gramos)}g{item.equivalencia_texto ? ` · ${sanitizePdf(item.equivalencia_texto)}` : ''}
                  </Text>
                </>
              )}
            </View>
            {!isLast && <View style={s.foodSeparator} />}
          </View>
        )
      })}
    </>
  )
}

// ─── MealSection ──────────────────────────────────────────────────────────────

function MealSection({ nombre, opciones }: { nombre: string; opciones: OpcionConItems[] }) {
  if (opciones.length === 0) return null
  return (
    <View style={{ marginBottom: 10 }} wrap={false}>
      <View style={s.sectionTitleRow}>
        <View style={s.sectionBar} />
        <Text style={s.sectionTitle}>{nombre}</Text>
      </View>
      <View style={s.optionsContainer}>
        {opciones.map((op, idx) => (
          <View
            key={op.id}
            style={[s.optionCol, idx < opciones.length - 1 ? s.optionColBorder : {}]}
          >
            <Text style={s.optionHeader}>
              {opciones.length > 1 ? `Opción ${op.numero_opcion}` : 'Alimentos'}
            </Text>
            <FoodItems items={op.items} />
          </View>
        ))}
      </View>
    </View>
  )
}

// ─── EntrPage ─────────────────────────────────────────────────────────────────

function EntrPage({ data }: { data: PlanPDFData }) {
  const { entr } = data
  const fases = [
    { key: 'pre' as const, label: 'Pre entrenamiento' },
    { key: 'intra' as const, label: 'Intra entrenamiento' },
    { key: 'post' as const, label: 'Post entrenamiento' },
  ].filter(({ key }) => entr[key].length > 0)

  if (fases.length === 0) return null

  return (
    <Page size="A4" style={s.page}>
      <PageHeader data={data} />

      <View style={s.sectionTitleRow}>
        <View style={s.sectionBar} />
        <Text style={s.sectionTitle}>Merienda Entrenamiento</Text>
        <Text style={s.sectionBadge}>Días de entreno</Text>
      </View>

      <View style={s.entrGrid}>
        {fases.map(({ key, label }, idx) => (
          <View
            key={key}
            style={[s.entrCol, idx < fases.length - 1 ? s.entrColBorder : {}]}
          >
            <Text style={s.entrColTitle}>{label}</Text>
            {entr[key].map((op, opIdx) => (
              <View key={op.id} style={{ marginBottom: opIdx < entr[key].length - 1 ? 12 : 0 }}>
                {entr[key].length > 1 && (
                  <Text style={s.opcionSubHeader}>Opción {op.numero_opcion}</Text>
                )}
                <FoodItems items={op.items} />
              </View>
            ))}
          </View>
        ))}
      </View>

      <PageFooter data={data} />
    </Page>
  )
}

// ─── ConsideracionesPage ──────────────────────────────────────────────────────

const CONSIDER_KEYS: Array<{ key: string; label: string }> = [
  { key: 'peso_alimentos', label: 'Peso de los alimentos' },
  { key: 'carnes',         label: 'Carnes' },
  { key: 'vegetales',      label: 'Vegetales' },
  { key: 'condimentos',    label: 'Condimentos' },
  { key: 'frutas',         label: 'Frutas' },
  { key: 'infusiones',     label: 'Infusiones' },
  { key: 'otras',          label: 'Otras consideraciones' },
]

function ConsiderBlock({ title, body }: { title: string; body: string }) {
  const lines = body.split('\n').filter((l) => l.trim())
  return (
    <View style={{ flexDirection: 'row', marginBottom: 8 }} wrap={false}>
      <View style={{ width: 3, backgroundColor: C.primary, borderRadius: 1.5 }} />
      <View style={{ flex: 1, backgroundColor: C.tableBg, paddingLeft: 10, paddingRight: 10, paddingTop: 8, paddingBottom: 8, borderTopRightRadius: 3, borderBottomRightRadius: 3 }}>
        <Text style={s.considBlockTitle}>{sanitizePdf(title)}</Text>
        <BlockBody lines={lines} />
      </View>
    </View>
  )
}

function ConsideracionesPage({ data }: { data: PlanPDFData }) {
  const { plan } = data
  if (!plan.consideraciones) return null

  // Try structured JSON format
  let jsonSections: Record<string, string> | null = null
  try {
    const parsed = JSON.parse(plan.consideraciones)
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      jsonSections = parsed as Record<string, string>
    }
  } catch {}

  if (jsonSections) {
    const visible = CONSIDER_KEYS.filter(({ key }) => jsonSections![key]?.trim())
    if (visible.length === 0) return null
    return (
      <Page size="A4" style={s.page}>
        <PageHeader data={data} />
        <Text style={s.considPageTitle}>Consideraciones generales</Text>
        {visible.map(({ key, label }) => (
          <ConsiderBlock key={key} title={label} body={jsonSections![key]} />
        ))}
        <PageFooter data={data} />
      </Page>
    )
  }

  // Legacy plain-text fallback
  const blocks = plan.consideraciones.split(/\n\n+/).filter((b) => b.trim())
  if (blocks.length === 0) return null
  return (
    <Page size="A4" style={s.page}>
      <PageHeader data={data} />
      <Text style={s.considPageTitle}>Consideraciones generales</Text>
      {blocks.map((block, i) => {
        const lines = block.split('\n').filter((l) => l.trim())
        if (lines.length === 0) return null
        const [first, ...rest] = lines
        const isTitle = rest.length > 0 && first.length <= 60 && !first.endsWith('.')
        return (
          <View key={i} style={{ flexDirection: 'row', marginBottom: 8 }} wrap={false}>
            <View style={{ width: 3, backgroundColor: C.primary, borderRadius: 1.5 }} />
            <View style={{ flex: 1, backgroundColor: C.tableBg, paddingLeft: 10, paddingRight: 10, paddingTop: 8, paddingBottom: 8, borderTopRightRadius: 3, borderBottomRightRadius: 3 }}>
              {isTitle ? (
                <>
                  <Text style={s.considBlockTitle}>{sanitizePdf(first)}</Text>
                  <BlockBody lines={rest} />
                </>
              ) : (
                <BlockBody lines={lines} />
              )}
            </View>
          </View>
        )
      })}
      <PageFooter data={data} />
    </Page>
  )
}

// ─── PlanDocument ─────────────────────────────────────────────────────────────

export function PlanDocument({ data }: { data: PlanPDFData }) {
  const hasEntr =
    data.entr.pre.length > 0 || data.entr.intra.length > 0 || data.entr.post.length > 0

  return (
    <Document title={`Plan - ${data.pacienteNombre}`} author="Gino Burone Nutrición">

      {/* ── Página 1: Comidas ── */}
      <Page size="A4" style={s.page}>
        <PageHeader data={data} />
        <MetadataBar data={data} />
        {data.comidasData.map(({ nombre, opciones }) => (
          <MealSection key={nombre} nombre={nombre} opciones={opciones} />
        ))}
        <PageFooter data={data} />
      </Page>

      {/* ── Página 2: Entrenamiento (si existe) ── */}
      {hasEntr ? <EntrPage data={data} /> : null}

      {/* ── Página 3: Consideraciones (si existen) ── */}
      <ConsideracionesPage data={data} />

    </Document>
  )
}
