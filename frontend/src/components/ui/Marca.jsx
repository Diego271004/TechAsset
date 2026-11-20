import { TEXTOS_MARCA } from '../../constants/marca.js'
import { useTemaDeLaPagina } from '../../hooks/useTemaDeLaPagina.js'
import horizontalClaro from '../../assets/marca/horizontal-sin-lema.svg'
import horizontalOscuro from '../../assets/marca/horizontal-sin-lema-oscuro.svg'
import estilos from './Marca.module.css'

// Formas del símbolo (kit del logo, guia-de-uso.md): una etiqueta de inventario con una T recortada y tres píxeles que suben.
export const ETIQUETA =
  'M104 40H168V56H184V72H200A16 16 0 0 1 216 88V200A16 16 0 0 1 200 216H104L40 128ZM72 128a16 16 0 1 0 32 0a16 16 0 1 0-32 0ZM124 84H196V108H172V180H148V108H124Z'
const ETIQUETA_PEQUENA =
  'M104 40H200A16 16 0 0 1 216 56V200A16 16 0 0 1 200 216H104L40 128ZM70 128a18 18 0 1 0 36 0a18 18 0 1 0-36 0ZM122 80H198V108H174V184H146V108H122Z'
export const PIXELES = Object.freeze([
  { x: 176, y: 30, lado: 14 },
  { x: 199, y: 18, lado: 11 },
  { x: 220, y: 10, lado: 8 },
])

// Tamaños mínimos de la guía: el símbolo completo no baja de 40 px de alto (debajo se usa el pequeño, sin píxeles) y la versión
// horizontal sin lema no baja de 120 px de ancho.
export const ALTO_MINIMO_SIMBOLO_COMPLETO = 40
export const ANCHO_MINIMO_HORIZONTAL = 120
const PROPORCION_HORIZONTAL = 256 / 783.156

/** Clase que fija la paleta: «auto» sigue el tema de la página; «claro» y «oscuro» la fuerzan. */
export const claseDeFondo = (fondo) => estilos[fondo] ?? estilos.auto

/**
 * La marca de TechAsset. `variante="simbolo"` (la etiqueta sola) o `"horizontal"` (símbolo y nombre, sin lema).
 * Dentro del sistema es SIEMPRE estática: la versión con movimiento es `MarcaAnimada` y solo se usa en la landing
 * y en el panel de marca del login.
 * - tamano: alto en px del símbolo, o ancho en px de la horizontal.
 * - fondo: 'auto' (tema de la página), 'claro' u 'oscuro' (la paleta para el fondo sobre el que se pone).
 * - decorativa: si junto a ella ya está escrito el nombre, se oculta a los lectores de pantalla para no repetirlo.
 */
export default function Marca({
  variante = 'simbolo',
  tamano = ALTO_MINIMO_SIMBOLO_COMPLETO,
  fondo = 'auto',
  decorativa = false,
  conTitulo = false,
  etiqueta = TEXTOS_MARCA.nombre,
  className = '',
}) {
  const tema = useTemaDeLaPagina()
  const accesible = decorativa ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': etiqueta }

  if (variante === 'horizontal') {
    const ancho = Math.max(ANCHO_MINIMO_HORIZONTAL, tamano)
    const oscuro = (fondo === 'auto' ? tema : fondo) === 'oscuro'
    return (
      <span className={`${estilos.horizontal} ${className}`} {...accesible}>
        <img
          src={oscuro ? horizontalOscuro : horizontalClaro}
          width={ancho}
          height={Math.round(ancho * PROPORCION_HORIZONTAL)}
          alt={decorativa ? '' : etiqueta}
        />
      </span>
    )
  }

  const completo = tamano >= ALTO_MINIMO_SIMBOLO_COMPLETO
  return (
    <svg
      className={`${estilos.simbolo} ${claseDeFondo(fondo)} ${className}`}
      viewBox={completo ? '0 0 256 256' : '40 40 176 176'}
      width={tamano}
      height={tamano}
      focusable="false"
      {...accesible}
    >
      {!decorativa && conTitulo && <title>{etiqueta}</title>}
      {completo ? (
        <g transform="translate(-7 14)">
          <path className={estilos.etiqueta} fillRule="evenodd" d={ETIQUETA} />
          <circle className={estilos.senal} cx="88" cy="128" r="8" />
          {PIXELES.map(({ x, y, lado }) => (
            <rect key={x} className={estilos.senal} x={x} y={y} width={lado} height={lado} rx="2" />
          ))}
        </g>
      ) : (
        <path className={estilos.etiqueta} fillRule="evenodd" d={ETIQUETA_PEQUENA} />
      )}
    </svg>
  )
}
