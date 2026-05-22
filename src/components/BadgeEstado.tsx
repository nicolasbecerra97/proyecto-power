const STYLES: Record<string, { bg: string; color: string; border: string }> = {
  activo:           { bg: '#E8F5E9', color: '#2E7D32', border: 'rgba(46,125,50,0.2)' },
  inactivo:         { bg: '#F3F4F6', color: '#6B7280', border: 'rgba(0,0,0,0.1)' },
  nuevo:            { bg: '#E3F2FD', color: '#1565C0', border: 'rgba(21,101,192,0.2)' },
  'sin registrar':  { bg: '#FFF3E0', color: '#E65100', border: 'rgba(230,81,0,0.2)' },
  'pago pendiente': { bg: '#FDECEA', color: '#D94F3D', border: 'rgba(217,79,61,0.2)' },
  'al día':         { bg: '#E8F5E9', color: '#2E7D32', border: 'rgba(46,125,50,0.2)' },
  'sin plan':       { bg: '#FFF3E0', color: '#E65100', border: 'rgba(230,81,0,0.2)' },
}

export default function BadgeEstado({
  estado,
  className = 'px-2.5 py-1',
}: {
  estado: string
  className?: string
}) {
  const style = STYLES[estado.toLowerCase()] ?? { bg: '#F3F4F6', color: '#6B7280', border: 'rgba(0,0,0,0.1)' }
  return (
    <span
      className={`text-xs font-semibold rounded-full ${className}`}
      style={{
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    >
      {estado}
    </span>
  )
}
