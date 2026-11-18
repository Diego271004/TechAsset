import estilos from './IconoCategoria.module.css'

const TRAZOS = {
  laptop: (
    <>
      <rect x="12" y="14" width="40" height="28" rx="2" />
      <path d="M4 48h56l-4 6H8z" />
    </>
  ),
  escritorio: (
    <>
      <rect x="18" y="6" width="28" height="52" rx="2" />
      <circle cx="32" cy="16" r="3" />
      <path d="M24 36h16M24 42h16M30 52h4" />
    </>
  ),
  monitor: (
    <>
      <rect x="6" y="10" width="52" height="34" rx="2" />
      <path d="M26 54h12M32 44v10" />
    </>
  ),
  impresora: (
    <>
      <rect x="16" y="8" width="32" height="16" />
      <rect x="6" y="24" width="52" height="22" rx="2" />
      <rect x="16" y="38" width="32" height="18" />
      <circle cx="50" cy="31" r="1.6" />
    </>
  ),
  tablet: (
    <>
      <rect x="14" y="6" width="36" height="52" rx="4" />
      <circle cx="32" cy="51" r="2" />
    </>
  ),
  proyector: (
    <>
      <rect x="6" y="22" width="52" height="24" rx="3" />
      <circle cx="42" cy="34" r="8" />
      <circle cx="42" cy="34" r="3" />
      <path d="M14 30h10M14 36h10M12 46v5M52 46v5" />
    </>
  ),
  red: (
    <>
      <rect x="6" y="36" width="52" height="16" rx="2" />
      <path d="M14 44h4M24 44h4M34 44h4M44 44h4M20 36V22M44 36V22" />
      <circle cx="20" cy="18" r="3" />
      <circle cx="44" cy="18" r="3" />
    </>
  ),
}

/** Ilustración de una categoría de equipo. Es decorativa: el nombre de la categoría siempre va escrito al lado. */
export default function IconoCategoria({ categoria, tamano = 48, className = '' }) {
  return (
    <svg
      className={`${estilos.icono} ${className}`}
      viewBox="0 0 64 64"
      width={tamano}
      height={tamano}
      aria-hidden="true"
      focusable="false"
    >
      {TRAZOS[categoria]}
    </svg>
  )
}
