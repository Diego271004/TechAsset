import { useParams } from 'react-router-dom'
import FormularioTarjeta from '../components/FormularioTarjeta/FormularioTarjeta.jsx'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import Button from '../components/ui/Button.jsx'
import CampoContrasena from '../components/ui/CampoContrasena.jsx'
import EsqueletoDeLista from '../components/ui/EsqueletoDeLista.jsx'
import InterruptorActivo from '../components/ui/InterruptorActivo.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { TEXTOS } from '../constants/messages.js'
import { OPCIONES_ROL } from '../constants/navegacion.js'
import { TEXTOS_USUARIO } from '../constants/textosEntrada.js'
import { useUsuarioForm } from '../hooks/useUsuarioForm.js'

/** Registrar un usuario (/usuarios/nuevo) o editarlo (/usuarios/:id/editar). Solo el Administrador (RN-09). */
export default function UsuarioFormPage() {
  const { id } = useParams()
  const form = useUsuarioForm(id)
  const { editando, carga } = form

  if (editando && (carga.cargando || carga.error)) {
    return carga.cargando ? (
      <EsqueletoDeLista texto={TEXTOS.cargando} />
    ) : (
      <AlertMessage tipo="error">
        {carga.error}{' '}
        <Button variante="enlace" onClick={carga.recargar}>
          {TEXTOS.reintentar}
        </Button>
      </AlertMessage>
    )
  }

  return (
    <FormularioTarjeta
      titulo={editando ? TEXTOS_USUARIO.tituloEditar : TEXTOS.tituloRegistrarUsuario}
      textoGuardar={editando ? TEXTOS_USUARIO.guardarCambios : TEXTOS.registrarUsuario}
      textoSecundario={TEXTOS.volver}
      enviando={form.enviando}
      alerta={form.alerta}
      onSubmit={form.handleSubmit}
      onCancelar={form.cancelar}
    >
      <TextInput
        {...form.campoDeTexto('nombres')}
        etiqueta={TEXTOS_USUARIO.etiquetaNombres}
        ayuda={TEXTOS_USUARIO.ayudaNombres}
        autoComplete="off"
      />
      <TextInput
        {...form.campoDeTexto('apellidos')}
        etiqueta={TEXTOS_USUARIO.etiquetaApellidos}
        ayuda={TEXTOS_USUARIO.ayudaApellidos}
        autoComplete="off"
      />
      {editando ? (
        <TextInput
          id="correo"
          nombre="correo"
          etiqueta={TEXTOS_USUARIO.etiquetaCorreo}
          valor={carga.entidad?.correo ?? ''}
          ayuda={TEXTOS_USUARIO.correoNoSeCambia}
          onChange={() => {}}
          soloLectura
        />
      ) : (
        <TextInput
          {...form.campoDeTexto('correo')}
          etiqueta={TEXTOS_USUARIO.etiquetaCorreo}
          ayuda={TEXTOS.ayudaCorreo}
          tipo="email"
          autoComplete="off"
        />
      )}
      <TextInput
        {...form.campoDeTexto('area')}
        etiqueta={TEXTOS_USUARIO.etiquetaArea}
        ayuda={TEXTOS_USUARIO.ayudaArea}
        autoComplete="off"
      />
      <SelectInput
        {...form.campoDeLista('rol')}
        etiqueta={TEXTOS.etiquetaRol}
        opciones={OPCIONES_ROL}
      />
      {!editando && (
        <>
          <InterruptorActivo
            id="habilitado"
            nombre="habilitado"
            etiqueta={TEXTOS_USUARIO.etiquetaEstado}
            activo={form.valores.habilitado}
            onChange={form.handleChange}
            deshabilitado={form.enviando}
            ayuda={TEXTOS_USUARIO.ayudaEstadoNuevo}
          />
          <CampoContrasena
            {...form.campoDeTexto('contrasena')}
            etiqueta={TEXTOS.etiquetaContrasenaInicial}
            permitirGenerar
          />
        </>
      )}
    </FormularioTarjeta>
  )
}
