import { TEXTOS } from '../../constants/messages.js'
import AlertMessage from '../ui/AlertMessage.jsx'
import Button from '../ui/Button.jsx'
import EsqueletoDeLista from '../ui/EsqueletoDeLista.jsx'
import FormularioTarjeta from './FormularioTarjeta.jsx'

/**
 * Una pantalla de formulario completa (registrar o editar): si hay que cargar lo que se edita (`carga`), muestra el
 * esqueleto mientras llega y el error con «Reintentar» si falla; después, la tarjeta con el formulario conectado a `form`
 * (envío sin doble clic, alerta general, cancelar). Las pantallas solo declaran sus campos.
 */
export default function PaginaDeFormulario({
  form,
  titulo,
  textoGuardar,
  carga = null,
  mensajeSinDatos = TEXTOS.errorServidor,
  children,
}) {
  if (carga && (carga.cargando || carga.error || !carga.entidad)) {
    return carga.cargando ? (
      <EsqueletoDeLista texto={TEXTOS.cargando} />
    ) : (
      <AlertMessage tipo="error">
        {carga.error ?? mensajeSinDatos}{' '}
        <Button variante="enlace" onClick={carga.recargar}>
          {TEXTOS.reintentar}
        </Button>
      </AlertMessage>
    )
  }

  return (
    <FormularioTarjeta
      titulo={titulo}
      textoGuardar={textoGuardar}
      textoSecundario={TEXTOS.volver}
      enviando={form.enviando}
      alerta={form.alerta}
      onSubmit={form.handleSubmit}
      onCancelar={form.cancelar}
    >
      {children}
    </FormularioTarjeta>
  )
}
