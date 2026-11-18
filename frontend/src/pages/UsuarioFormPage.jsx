import FormularioTarjeta from '../components/FormularioTarjeta/FormularioTarjeta.jsx'
import CampoContrasena from '../components/ui/CampoContrasena.jsx'
import InterruptorActivo from '../components/ui/InterruptorActivo.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { TEXTOS } from '../constants/messages.js'
import { OPCIONES_ROL } from '../constants/navegacion.js'
import { useUsuarioForm } from '../hooks/useUsuarioForm.js'
import { LIMITES } from '../utils/validators.js'

export default function UsuarioFormPage() {
  const form = useUsuarioForm()

  return (
    <FormularioTarjeta
      titulo={TEXTOS.tituloRegistrarUsuario}
      textoGuardar={TEXTOS.registrarUsuario}
      textoSecundario={TEXTOS.volver}
      enviando={form.enviando}
      alerta={form.alerta}
      onSubmit={form.handleSubmit}
      onCancelar={form.cancelar}
    >
      <TextInput
        {...form.campoDeTexto('nombreCompleto')}
        etiqueta={TEXTOS.etiquetaNombreCompleto}
        ayuda={`${form.valores.nombreCompleto.length} de ${LIMITES.nombreCompleto} caracteres`}
        autoComplete="off"
      />
      <TextInput
        {...form.campoDeTexto('correo')}
        etiqueta="Correo institucional"
        ayuda={TEXTOS.ayudaCorreo}
        tipo="email"
        autoComplete="off"
      />
      <SelectInput
        {...form.campoDeLista('rol')}
        etiqueta={TEXTOS.etiquetaRol}
        opciones={OPCIONES_ROL}
      />
      <InterruptorActivo
        id="activo"
        nombre="activo"
        etiqueta={TEXTOS.etiquetaEstadoCuenta}
        activo={form.valores.activo}
        onChange={form.handleChange}
        deshabilitado={form.enviando}
      />
      <CampoContrasena
        {...form.campoDeTexto('contrasena')}
        etiqueta={TEXTOS.etiquetaContrasenaInicial}
        permitirGenerar
      />
    </FormularioTarjeta>
  )
}
