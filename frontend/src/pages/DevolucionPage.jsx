import { useParams } from 'react-router-dom'
import PaginaDeFormulario from '../components/FormularioTarjeta/PaginaDeFormulario.jsx'
import DateInput from '../components/ui/DateInput.jsx'
import EtiquetaCodigo from '../components/ui/EtiquetaCodigo.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { useDevolucionForm } from '../hooks/useDevolucionForm.js'
import { isoAFecha } from '../utils/fechas.js'
import estilos from './DevolucionPage.module.css'

/** /prestamos/:id/devolver. Las observaciones son obligatorias (RN-10); la fecha real es hoy salvo que se corrija. */
export default function DevolucionPage() {
  const { id } = useParams()
  const form = useDevolucionForm(id)
  const prestamo = form.carga.entidad

  return (
    <PaginaDeFormulario
      form={form}
      carga={form.carga}
      mensajeSinDatos={TEXTOS_PRESTAMO.prestamoNoDisponible}
      titulo={TEXTOS_PRESTAMO.tituloDevolucion}
      textoGuardar={TEXTOS_PRESTAMO.guardarDevolucion}
    >
      <section className={estilos.resumen} aria-label={TEXTOS_PRESTAMO.resumenDelPrestamo}>
        <EtiquetaCodigo codigo={prestamo?.codigoPatrimonial} />
        <p>
          {TEXTOS_PRESTAMO.prestamoDe(
            prestamo?.equipoNombre,
            prestamo?.usuarioNombre,
            isoAFecha(prestamo?.fechaPrestamo),
            isoAFecha(prestamo?.fechaDevolucion),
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
    </PaginaDeFormulario>
  )
}
