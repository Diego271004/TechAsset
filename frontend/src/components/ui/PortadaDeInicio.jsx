import { Link } from 'react-router-dom'
import estilos from './PortadaDeInicio.module.css'

/**
 * La portada de una pantalla de inicio: un sobretítulo, un titular, una frase de apoyo y, si hace falta, una acción
 * (`accion` = { texto, to }, dibujada como enlace) o contenido propio (`children`). `nivel` fija el encabezado del titular
 * (1 en la landing, que no tiene otro h1; 2 dentro de una pantalla con su propio título). Los hexágonos son la marca decorativa.
 */
export default function PortadaDeInicio({
  id,
  sobretitulo,
  titulo,
  detalle,
  nivel = 2,
  accion,
  children,
}) {
  const Titular = `h${nivel}`
  return (
    <section className={estilos.portada} aria-labelledby={id}>
      <svg
        className={estilos.marca}
        viewBox="0 0 220 160"
        width="220"
        height="160"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M60 10 100 33v46L60 102 20 79V33z" />
        <path d="M130 50 170 73v46l-40 23-40-23V73z" />
        <path d="M150 -10 190 13v46l-40 23-40-23V13z" />
      </svg>
      <div className={estilos.texto}>
        {sobretitulo && <p className={estilos.sobretitulo}>{sobretitulo}</p>}
        <Titular id={id} className={estilos.titulo}>
          {titulo}
        </Titular>
        <p className={estilos.detalle}>{detalle}</p>
      </div>
      {accion && (
        <Link to={accion.to} className={estilos.accion}>
          {accion.texto}
        </Link>
      )}
      {children}
    </section>
  )
}
