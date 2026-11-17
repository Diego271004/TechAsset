import { Link } from 'react-router-dom'
import estilos from './Button.module.css'

/**
 * Botón único del sistema. Variantes: primario (azul sólido), secundario (con borde), rechazar (contorno rojo),
 * confirmarRechazo (rojo sólido, solo en el modal) y enlace (texto, como "Cancelar" del login). Sobre el fondo
 * oscuro del menú lateral: sobreOscuro (con borde, abre el menú en móvil) y sobreOscuroLista (fila, cierra la sesión).
 * Con `to` se dibuja como enlace de navegación (mismo aspecto) para ir a otra pantalla sin simular un botón.
 * Con `cargando` muestra el spinner y el texto de carga, y no responde a más clics (sin perder el foco).
 */
export default function Button({
  variante = 'primario',
  tipo = 'button',
  cargando = false,
  textoCarga,
  deshabilitado = false,
  onClick,
  className = '',
  inputRef,
  to,
  children,
  ...resto
}) {
  const alHacerClic = (evento) => {
    if (cargando) {
      evento.preventDefault()
      return
    }
    onClick?.(evento)
  }

  const clases = `${estilos.boton} ${estilos[variante]} ${className}`

  if (to) {
    return (
      <Link {...resto} to={to} className={clases}>
        {children}
      </Link>
    )
  }

  return (
    <button
      {...resto}
      ref={inputRef}
      type={tipo}
      className={clases}
      disabled={deshabilitado}
      aria-busy={cargando || undefined}
      aria-disabled={cargando || undefined}
      onClick={alHacerClic}
    >
      {cargando && <span className={estilos.spinner} aria-hidden="true" />}
      {cargando && textoCarga ? textoCarga : children}
    </button>
  )
}
