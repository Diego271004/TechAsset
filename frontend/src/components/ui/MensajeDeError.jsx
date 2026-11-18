import { IconoError } from './Icono.jsx'

/** El error de un campo: icono + texto (el significado nunca depende solo del color). Lo usan todos los campos del sistema. */
export default function MensajeDeError({ id, claseTexto, claseIcono, children }) {
  return (
    <p id={id} className={claseTexto}>
      <IconoError className={claseIcono} />
      <span>{children}</span>
    </p>
  )
}
