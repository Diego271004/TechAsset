import { TEXTOS } from '../../constants/messages.js'
import AlertMessage from '../ui/AlertMessage.jsx'
import Button from '../ui/Button.jsx'
import PageHeader from '../ui/PageHeader.jsx'
import estilos from './FormularioTarjeta.module.css'

/**
 * Estructura común de las pantallas de registro (usuario, equipo, préstamo): título, tarjeta con el
 * formulario (con una `instruccion` bajo el título, p. ej. «Todos los campos son obligatorios», y un panel `lateral` opcional a su derecha), mensaje de error y el grupo de botones (el secundario sale sin enviar («Volver» o «Limpiar formulario») y el primario va a la derecha).
 */
export default function FormularioTarjeta({
  titulo,
  textoGuardar,
  textoSecundario,
  enviando,
  alerta,
  instruccion = null,
  onSubmit,
  onCancelar,
  lateral = null,
  barraInferior = null,
  children,
}) {
  const contenido = (
    <>
      <PageHeader titulo={titulo} />
      <div className={lateral ? estilos.conLateral : undefined}>
        <form className={estilos.tarjeta} onSubmit={onSubmit} noValidate>
          {instruccion && <p className={estilos.instruccion}>{instruccion}</p>}
          {alerta && <AlertMessage tipo={alerta.tipo}>{alerta.mensaje}</AlertMessage>}
          {children}
          {barraInferior}
          <div className={estilos.acciones}>
            <Button variante="secundario" onClick={onCancelar} deshabilitado={enviando}>
              {textoSecundario}
            </Button>
            <Button
              variante="primario"
              tipo="submit"
              cargando={enviando}
              textoCarga={TEXTOS.guardando}
            >
              {textoGuardar}
            </Button>
          </div>
        </form>
        {lateral}
      </div>
    </>
  )

  if (!lateral) {
    return <div className={estilos.contenedorSimple}>{contenido}</div>
  }
  return contenido
}
