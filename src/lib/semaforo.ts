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

export const SEMAFORO_STYLES: Record<SemaforoColor, { dot: string; bg: string; text: string; border: string }> = {
  azul:     { dot: '#1565C0', bg: '#E3F2FD', text: '#1565C0', border: '#90CAF9' },
  verde:    { dot: '#27AE60', bg: '#E8F5E9', text: '#27AE60', border: '#A5D6A7' },
  amarillo: { dot: '#F57C00', bg: '#FFF3E0', text: '#F57C00', border: '#FFCC80' },
  rojo:     { dot: '#D94F3D', bg: '#FDECEA', text: '#D94F3D', border: '#EF9A9A' },
}

export function semaforoLabel(color: SemaforoColor, pct: number): string {
  if (color === 'azul') return 'En categoría ✓'
  return `${pct.toFixed(1)}% por bajar`
}
