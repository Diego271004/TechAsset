import FormularioTarjeta from '../components/FormularioTarjeta/FormularioTarjeta.jsx'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import DateInput from '../components/ui/DateInput.jsx'
import SelectorDeColaborador from '../components/ui/SelectorDeColaborador.jsx'
import SelectorDeEquipo from '../components/ui/SelectorDeEquipo.jsx'
import { TEXTOS } from '../constants/messages.js'
import { ROLES } from '../constants/navegacion.js'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePrestamoForm } from '../hooks/usePrestamoForm.js'

/**
 * /prestamos/nuevo. El Colaborador pide un equipo (queda Pendiente hasta que Tecnología decide); el Responsable de
 * Tecnología lo registra a nombre de un colaborador y queda Activo de inmediato (S-31).
 */
export default function PrestamoFormPage() {
  const { sesion } = useAuth()
  const directo = sesion.rol === ROLES.responsable
  const form = usePrestamoForm({ directo })

  return (
    <FormularioTarjeta
      titulo={directo ? TEXTOS_PRESTAMO.tituloRegistrarDirecto : TEXTOS_PRESTAMO.tituloSolicitar}
      textoGuardar={
        directo ? TEXTOS_PRESTAMO.textoRegistrarDirecto : TEXTOS_PRESTAMO.textoSolicitar
      }
      textoSecundario={TEXTOS.volver}
      enviando={form.enviando}
      alerta={form.alerta}
      onSubmit={form.handleSubmit}
      onCancelar={form.cancelar}
    >
      {directo && (
        <>
          <AlertMessage tipo="info">{TEXTOS_PRESTAMO.ayudaRegistroDirecto}</AlertMessage>
          <SelectorDeColaborador {...form.campoDeLista('usuarioId')} />
        </>
      )}
      <SelectorDeEquipo {...form.campoDeLista('equipoId')} />
      <DateInput
        {...form.campoDeTexto('fechaPrestamo')}
        etiqueta={TEXTOS_PRESTAMO.etiquetaFechaPrestamo}
        ayuda={TEXTOS_PRESTAMO.ayudaFecha}
      />
      <DateInput
        {...form.campoDeTexto('fechaDevolucion')}
        etiqueta={TEXTOS_PRESTAMO.etiquetaFechaDevolucion}
        ayuda={`${TEXTOS_PRESTAMO.ayudaFecha} ${TEXTOS_PRESTAMO.ayudaFechaDevolucion}`}
      />
    </FormularioTarjeta>
  )
}
