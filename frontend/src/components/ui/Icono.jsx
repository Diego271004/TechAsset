/**
 * Iconos de interfaz de TechAsset, dibujados a mano en el mismo lenguaje que la etiqueta de inventario y los iconos de
 * categoría: cuadrícula de 24, trazo de 2, extremos y uniones redondeados, esquinas casi rectas (radio 1) y, en los iconos
 * de sección, la esquina cortada y el orificio de la etiqueta. Sin librerías de iconos. Son decorativos (aria-hidden):
 * el significado siempre va también en texto.
 */
const ETIQUETA = 'M4 4h12l4 4v12H4z'

const TRAZOS = {
  exito: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 3 3 5-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5h.01" />
    </>
  ),
  aviso: (
    <>
      <path d="M12 3 22 20H2z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  calendario: (
    <>
      <path d="M3 5h14l4 4v12H3z" />
      <path d="M3 10h18M8 3v4M15 3v4" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  flecha: <path d="m6 9 6 6 6-6" />,
  flechaIzquierda: <path d="M19 12H5m6-6-6 6 6 6" />,
  flechaDerecha: <path d="M5 12h14m-6-6 6 6-6 6" />,
  marca: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  equis: <path d="m6 6 12 12M18 6 6 18" />,
  menos: <path d="M6 12h12" />,
  mas: <path d="M12 5v14M5 12h14" />,
  dashboard: (
    <>
      <path d={ETIQUETA} />
      <path d="M8 16v-3M12 16V9M16 16v-2" />
    </>
  ),
  prestamos: (
    <>
      <path d={ETIQUETA} />
      <path d="M8 12h8m-3-3 3 3-3 3" />
    </>
  ),
  nuevoPrestamo: (
    <>
      <path d={ETIQUETA} />
      <path d="M12 9v6M9 12h6" />
    </>
  ),
  equipos: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  usuarios: (
    <>
      <path d={ETIQUETA} />
      <circle cx="12" cy="10.5" r="2" />
      <path d="M8 17c0-2 1.8-3 4-3s4 1 4 3" />
    </>
  ),
  reportes: (
    <>
      <path d="M4 20h16" />
      <rect x="5" y="11" width="3" height="9" />
      <rect x="10.5" y="5" width="3" height="15" />
      <rect x="16" y="14" width="3" height="6" />
    </>
  ),
  historial: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  ayuda: (
    <>
      <path d={ETIQUETA} />
      <path d="M9.5 10.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 17h.01" />
    </>
  ),
  luna: <path d="M19 15a8 8 0 0 1-10-10 8 8 0 1 0 10 10z" />,
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.5 5.5h.01M18.5 5.5h.01M5.5 18.5h.01M18.5 18.5h.01" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  salir: <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />,
  contraer: <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />,
  expandir: <path d="m13 17 5-5-5-5M6 17l5-5-5-5" />,
}

export const NOMBRES_ICONO = Object.keys(TRAZOS)

export function Icono({ nombre, className, tamano = 16 }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {TRAZOS[nombre]}
    </svg>
  )
}

/**
 * Único icono de error de todo el sistema (hallazgo U3): círculo relleno con exclamación.
 * Lo usan AlertMessage y todos los campos, nadie dibuja el suyo.
 */
export function IconoError({ className }) {
  return (
    <svg
      className={className}
      data-icono="error"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path d="M12 7v6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="16.8" r="1.3" fill="#fff" />
    </svg>
  )
}
