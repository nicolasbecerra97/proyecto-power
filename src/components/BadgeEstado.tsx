const STYLES: Record<string, { bg: string; color: string }> = {
  activo:           { bg: '#E8F5E9', color: '#2E7D32' },
  inactivo:         { bg: '#F8F9FA', color: '#6C757D' },
  nuevo:            { bg: '#E3F2FD', color: '#1565C0' },
  'sin registrar':  { bg: '#FFF3E0', color: '#E65100' },
  'pago pendiente': { bg: '#FDECEA', color: '#D94F3D' },
  'al día':         { bg: '#E8F5E9', color: '#2E7D32' },
  'sin plan':       { bg: '#FFF3E0', color: '#E65100' },
}

export default function BadgeEstado({
  estado,
  className = 'px-2.5 py-1',
}: {
  estado: string
  className?: string
}) {
  const style = STYLES[estado.toLowerCase()] ?? { bg: '#F8F9FA', color: '#6C757D' }
  return (
    <span
      className={`text-xs font-medium rounded-full ${className}`}
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      {estado}
    </span>
  )
}
