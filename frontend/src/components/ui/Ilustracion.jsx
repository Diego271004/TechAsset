import estilos from './Ilustracion.module.css'

const SUELO = 'M18 98h124'

// Etiqueta de inventario (el motivo de la marca): esquina cortada y orificio. Cada dibujo la coloca y la gira distinto.
function Etiqueta({ x, y, giro = 0, discontinua = false, children }) {
  return (
    <g
      className={discontinua ? estilos.discontinuo : undefined}
      transform={`translate(${x} ${y}) rotate(${giro})`}
    >
      <path className={discontinua ? undefined : estilos.relleno} d="M0 0H32L44 12V58H0Z" />
      <circle cx="16" cy="9" r="3" />
      {children}
    </g>
  )
}

// Un equipo dibujado solo con su contorno, para indicar «aquí iría uno».
const Equipo = ({ x, y }) => (
  <g className={estilos.discontinuo}>
    <rect x={x} y={y} width="46" height="30" rx="2" />
    <path d={`M${x - 8} ${y + 36}h62l-4 6H${x - 4}z`} />
  </g>
)

const DIBUJOS = {
  sinEquipos: (
    <>
      <path d={SUELO} />
      <path d="M30 98V54M130 98V54" />
      <Equipo x={48} y={52} />
      <Etiqueta x={104} y={24} giro={8}>
        <path className={estilos.acento} d="M22 34v14M15 41h14" />
      </Etiqueta>
    </>
  ),
  sinPrestamos: (
    <>
      <path d={SUELO} />
      <Etiqueta x={30} y={36} giro={-6}>
        <path d="M10 30h24M10 38h16" />
      </Etiqueta>
      <circle className={estilos.relleno} cx="112" cy="62" r="24" />
      <path className={estilos.acento} d="M112 46v16l10 7" />
      <path className={estilos.discontinuo} d="M84 62h-6" />
    </>
  ),
  sinUsuarios: (
    <>
      <path d={SUELO} />
      <circle className={estilos.relleno} cx="62" cy="42" r="16" />
      <path d="M32 98c0-20 13-30 30-30s30 10 30 30" />
      <path className={estilos.acento} d="M114 40v20M104 50h20" />
    </>
  ),
  sinMovimientos: (
    <>
      <path d={SUELO} />
      <rect className={estilos.relleno} x="34" y="22" width="64" height="76" rx="2" />
      <path d="M46 42h40M46 56h40M46 70h24" />
      <circle cx="112" cy="70" r="20" className={estilos.discontinuo} />
      <path className={estilos.acento} d="M112 58v12l8 5" />
    </>
  ),
  sinResultados: (
    <>
      <path d={SUELO} />
      <Etiqueta x={104} y={30} giro={8} discontinua />
      <circle className={estilos.relleno} cx="68" cy="56" r="26" />
      <path className={estilos.acento} d="m88 76 22 22" />
      <path d="M58 56h20" />
    </>
  ),
  error: (
    <>
      <path d={SUELO} />
      <Etiqueta x={56} y={24} giro={-4}>
        <path className={estilos.acento} d="M22 22v18M22 48v.01" />
      </Etiqueta>
      <path className={estilos.discontinuo} d="M34 40l-8-8M126 40l8-8M30 70l-10 2M130 70l10 2" />
    </>
  ),
  sinPermiso: (
    <>
      <path d={SUELO} />
      <Etiqueta x={40} y={24} giro={-5}>
        <path d="M10 34h24M10 42h14" />
      </Etiqueta>
      <rect className={estilos.relleno} x="96" y="58" width="36" height="32" rx="2" />
      <path className={estilos.acento} d="M104 58V50a10 10 0 0 1 20 0v8M114 70v8" />
    </>
  ),
  bienvenida: (
    <>
      <path d={SUELO} />
      <Equipo x={88} y={56} />
      <Etiqueta x={38} y={22} giro={-6}>
        <path className={estilos.acento} d="m12 36 7 7 14-16" />
      </Etiqueta>
    </>
  ),
}

/** Ilustración propia de TechAsset para estados vacíos, errores y bienvenida. Decorativa: el mensaje va escrito al lado. */
export default function Ilustracion({ nombre, ancho = 160, className = '' }) {
  return (
    <svg
      className={`${estilos.dibujo} ${className}`}
      viewBox="0 0 160 120"
      width={ancho}
      height={(ancho * 120) / 160}
      aria-hidden="true"
      focusable="false"
    >
      {DIBUJOS[nombre]}
    </svg>
  )
}

export const NOMBRES_ILUSTRACION = Object.keys(DIBUJOS)
