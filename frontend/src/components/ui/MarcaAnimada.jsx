import { useEffect, useState } from 'react'
import { TEXTOS_MARCA } from '../../constants/marca.js'
import { useMovimientoReducido } from '../../hooks/useTemaDeLaPagina.js'
import { ETIQUETA, PIXELES, claseDeFondo } from './Marca.jsx'
import estilos from './Marca.module.css'

/**
 * Marca animada de TechAsset (Fase 9).
 * - Usada exclusivamente en la Landing Page y en el panel izquierdo del Login.
 * - La etiqueta se balancea desde el orificio (88, 128) y los píxeles suben y se disuelven.
 * - Botón visible para pausar / reanudar el movimiento con estado accesible, o bien `pausadaExterna`: un botón de pausa que
 *   vive en otro componente (el del estante de la landing) manda sobre esta marca, que entonces no muestra el suyo.
 * - Detenida por completo con prefers-reduced-motion: reduce.
 * - Admite `reaccion` (aria-hidden) al detectar correo válido.
 * - Admite `escaneando` (< 800 ms) para el cierre de sesión al autenticar.
 */
export default function MarcaAnimada({
  tamano = 160,
  fondo = 'oscuro',
  decorativa = true,
  reaccion = false,
  escaneando = false,
  mostrarBotonPausa = true,
  pausadaInicial = false,
  pausadaExterna = undefined,
  className = '',
}) {
  const reducedMotion = useMovimientoReducido()
  const [pausada, setPausada] = useState(pausadaInicial)
  const [reaccionPrevia, setReaccionPrevia] = useState(reaccion)
  const [ondaActiva, setOndaActiva] = useState(false)

  // Ajuste durante render al cambiar la prop reaccion (patrón recomendado de React)
  if (reaccion !== reaccionPrevia) {
    setReaccionPrevia(reaccion)
    if (reaccion && !reducedMotion && !pausada) {
      setOndaActiva(true)
    } else {
      setOndaActiva(false)
    }
  }

  // Apaga la onda tras los 600 ms de duración
  useEffect(() => {
    if (ondaActiva) {
      const timer = setTimeout(() => setOndaActiva(false), 600)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [ondaActiva])

  const estaPausada = reducedMotion || (pausadaExterna ?? pausada)
  const textoBoton = estaPausada ? TEXTOS_MARCA.reanudarAnimacion : TEXTOS_MARCA.pausarAnimacion
  const accesible = decorativa
    ? { 'aria-hidden': 'true' }
    : { role: 'img', 'aria-label': TEXTOS_MARCA.nombre }

  return (
    <div
      className={`${estilos.contenedorAnimado} ${estaPausada ? estilos.pausado : ''} ${className}`}
      data-testid="marca-animada-contenedor"
    >
      <svg
        className={`${estilos.svgAnimado} ${claseDeFondo(fondo)}`}
        viewBox="0 0 256 256"
        width={tamano}
        height={tamano}
        focusable="false"
        {...accesible}
      >
        {!decorativa && <title>{TEXTOS_MARCA.nombre}</title>}
        <g transform="translate(-7 14)">
          <g className={`${estilos.tag} ${!estaPausada ? estilos.tagAnimada : ''}`}>
            <path className={estilos.etiqueta} fillRule="evenodd" d={ETIQUETA} />
            <circle className={estilos.senal} cx="88" cy="128" r="8" />
            {ondaActiva && (
              <circle
                className={estilos.ondaReaccion}
                data-testid="onda-reaccion"
                cx="88"
                cy="128"
                r="8"
                fill="none"
                stroke="var(--marca-senal)"
                aria-hidden="true"
              />
            )}
          </g>
          {PIXELES.map(({ x, y, lado }, indice) => (
            <rect
              key={x}
              className={`${estilos.senal} ${estilos.px} ${
                !estaPausada ? `${estilos.pxAnimado} ${estilos[`p${indice}`] ?? ''}` : ''
              }`}
              x={x}
              y={y}
              width={lado}
              height={lado}
              rx="2"
            />
          ))}

          {/* Efecto de escaneo previo al ingreso al sistema (< 800 ms) */}
          {escaneando && !reducedMotion && (
            <g aria-hidden="true">
              <rect
                className={estilos.rayoEscaneo}
                x="40"
                y="30"
                width="180"
                height="4"
                fill="var(--marca-senal)"
                rx="2"
              />
            </g>
          )}
        </g>
      </svg>

      {/* Anuncio audible al escanear */}
      {escaneando && (
        <span className="solo-lector" role="status" aria-live="polite">
          {TEXTOS_MARCA.escaneando}
        </span>
      )}

      {/* Botón visible de pausa/reanudación (solo aria-label que cambia con el estado, sin aria-pressed) */}
      {mostrarBotonPausa && !reducedMotion && (
        <button
          type="button"
          className={estilos.botonPausa}
          aria-label={textoBoton}
          onClick={() => setPausada((p) => !p)}
        >
          <span aria-hidden="true">{pausada ? '▶' : '⏸'}</span>
          <span>{textoBoton}</span>
        </button>
      )}
    </div>
  )
}
