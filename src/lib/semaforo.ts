export type SemaforoColor = 'rojo' | 'amarillo' | 'verde' | 'azul'

export function calcSemaforo(pesoActual: number, categoriaKg: number): SemaforoColor {
  const pct = ((pesoActual - categoriaKg) / pesoActual) * 100
  if (pct <= 0) return 'azul'
  if (pct <= 3) return 'verde'
  if (pct <= 5) return 'amarillo'
  return 'rojo'
}

export function calcPctPorBajar(pesoActual: number, categoriaKg: number): number {
  return parseFloat(((pesoActual - categoriaKg) / pesoActual * 100).toFixed(1))
}

export const SEMAFORO_STYLES: Record<SemaforoColor, {
  dot: string
  bg: string
  text: string
  border: string
  borderLeft: string
  headerGradient: string
  solidBg: string
}> = {
  azul:     { dot: '#1565C0', bg: '#E3F2FD', text: '#1565C0', border: '#90CAF9', borderLeft: '#1565C0', headerGradient: 'linear-gradient(to right, #F0F4FF, #ffffff)', solidBg: '#1565C0' },
  verde:    { dot: '#27AE60', bg: '#E8F5E9', text: '#2E7D32', border: '#A5D6A7', borderLeft: '#2E7D32', headerGradient: 'linear-gradient(to right, #F1F8F1, #ffffff)', solidBg: '#2E7D32' },
  amarillo: { dot: '#F57C00', bg: '#FFF3E0', text: '#F57F17', border: '#FFCC80', borderLeft: '#F57F17', headerGradient: 'linear-gradient(to right, #FFFBF0, #ffffff)', solidBg: '#F57F17' },
  rojo:     { dot: '#C62828', bg: '#FDECEA', text: '#C62828', border: '#EF9A9A', borderLeft: '#C62828', headerGradient: 'linear-gradient(to right, #FFF5F5, #ffffff)', solidBg: '#C62828' },
}

export function semaforoLabel(color: SemaforoColor, pct: number): string {
  if (color === 'azul') return 'En categoría ✓'
  return `${pct.toFixed(1)}% por bajar`
}
