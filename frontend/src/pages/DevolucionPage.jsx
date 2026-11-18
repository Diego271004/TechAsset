import { useParams } from 'react-router-dom'
import FormularioTarjeta from '../components/FormularioTarjeta/FormularioTarjeta.jsx'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import Button from '../components/ui/Button.jsx'
import DateInput from '../components/ui/DateInput.jsx'
import EsqueletoDeLista from '../components/ui/EsqueletoDeLista.jsx'
import EtiquetaCodigo from '../components/ui/EtiquetaCodigo.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { TEXTOS } from '../constants/messages.js'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { useDevolucionForm } from '../hooks/useDevolucionForm.js'
import { isoAFecha } from '../utils/fechas.js'
import estilos from './DevolucionPage.module.css'

/** /prestamos/:id/devolver. Las observaciones son obligatorias (RN-10); la fecha real es hoy salvo que se corrija. */
export default function DevolucionPage() {
  const { id } = useParams()
  const form = useDevolucionForm(id)
  const { entidad: prestamo, cargando, error, recargar } = form.carga

  if (cargando || error || !prestamo) {
    return cargando ? (
      <EsqueletoDeLista texto={TEXTOS.cargando} />
    ) : (
      <AlertMessage tipo="error">
        {error ?? TEXTOS_PRESTAMO.prestamoNoDisponible}{' '}
        <Button variante="enlace" onClick={recargar}>
          {TEXTOS.reintentar}
        </Button>
      </AlertMessage>
    )
  }

  return (
    <FormularioTarjeta
      titulo={TEXTOS_PRESTAMO.tituloDevolucion}
      textoGuardar={TEXTOS_PRESTAMO.guardarDevolucion}
      textoSecundario={TEXTOS.volver}
      enviando={form.enviando}
      alerta={form.alerta}
      onSubmit={form.handleSubmit}
      onCancelar={form.cancelar}
    >
      <section className={estilos.resumen} aria-label={TEXTOS_PRESTAMO.resumenDelPrestamo}>
        <EtiquetaCodigo codigo={prestamo.codigoPatrimonial} />
        <p>
          {TEXTOS_PRESTAMO.prestamoDe(
            prestamo.equipoNombre,
            prestamo.usuarioNombre,
            isoAFecha(prestamo.fechaPrestamo),
            isoAFecha(prestamo.fechaDevolucion),
          )}
        </p>
      </section>
      <DateInput
        {...form.campoDeTexto('fechaDevolucionReal')}
        etiqueta={TEXTOS_PRESTAMO.etiquetaFechaReal}
        ayuda={TEXTOS_PRESTAMO.ayudaFechaReal}
      />
      <TextInput
        {...form.campoDeTexto('observaciones')}
        etiqueta={TEXTOS_PRESTAMO.etiquetaObservaciones}
        ayuda={TEXTOS_PRESTAMO.ayudaObservaciones}
        multilinea
        filas={4}
      />
    </FormularioTarjeta>
  )
}
