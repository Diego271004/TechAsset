import { Navigate } from 'react-router-dom'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import Button from '../components/ui/Button.jsx'
import Ilustracion from '../components/ui/Ilustracion.jsx'
import IconoCategoria from '../components/ui/IconoCategoria.jsx'
import InterruptorDeTema from '../components/ui/InterruptorDeTema.jsx'
import PasswordInput from '../components/ui/PasswordInput.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { RUTA_INICIAL_POR_ROL } from '../constants/navegacion.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useLoginForm } from '../hooks/useLoginForm.js'
import logo from '../assets/logo-techasset.svg'
import estilos from './LoginPage.module.css'

const CATEGORIAS_DEL_PANEL = [
  { id: 'laptop', texto: TEXTOS.loginLaptops },
  { id: 'monitor', texto: TEXTOS.loginMonitores },
  { id: 'red', texto: TEXTOS.loginRed },
]

export default function LoginPage() {
  const { sesion, sesionTerminada } = useAuth()
  const form = useLoginForm()

  if (sesion) return <Navigate to={RUTA_INICIAL_POR_ROL[sesion.rol] ?? '/'} replace />

  const { enviando } = form

  return (
    <div className={estilos.pagina}>
      <aside className={estilos.panel}>
        <div className={estilos.texto}>
          <p className={estilos.empresa}>{TEXTOS.empresa}</p>
          <div data-testid="encabezado-panel">
            <p className={estilos.marca}>{TEXTOS.nombreProducto}</p>
            <p className={estilos.lema}>{TEXTOS.lemaLogin}</p>
          </div>
          <ul className={estilos.categorias} aria-label={TEXTOS.loginEquipos}>
            {CATEGORIAS_DEL_PANEL.map(({ id, texto }) => (
              <li key={id}>
                <IconoCategoria categoria={id} tamano={28} />
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <Ilustracion nombre="bienvenida" ancho={260} className={estilos.dibujo} />
      </aside>
      <main className={estilos.contenido}>
        <div className={estilos.tarjeta}>
          <span className={estilos.logo}>
            <img src={logo} width="56" height="56" alt={TEXTOS.nombreProducto} />
          </span>
          <form className={estilos.formulario} onSubmit={form.handleSubmit} noValidate>
            <h1>{TEXTOS.tituloLogin}</h1>
            <p className={estilos.subtitulo}>{TEXTOS.subtituloLogin}</p>

            {sesionTerminada && !form.alerta && (
              <AlertMessage tipo="info">{MENSAJES.sesionTerminada}</AlertMessage>
            )}
            {form.alerta && (
              <AlertMessage tipo={form.alerta.tipo}>{form.alerta.mensaje}</AlertMessage>
            )}

            <TextInput
              {...form.campoDeTexto('correo')}
              etiqueta={TEXTOS.etiquetaCorreo}
              ayuda={TEXTOS.ayudaCorreo}
              tipo="email"
              autoComplete="username"
            />
            <PasswordInput
              {...form.campoDeTexto('contrasena')}
              etiqueta={TEXTOS.etiquetaContrasena}
              mostrando={form.mostrarContrasena}
              onAlternar={form.alternarMostrarContrasena}
              autoComplete="current-password"
            />

            <div className={estilos.boton}>
              <Button tipo="submit" cargando={enviando} textoCarga={TEXTOS.verificandoCredenciales}>
                {TEXTOS.botonIngresar}
              </Button>
            </div>
            {enviando && (
              <div className={estilos.centrado}>
                <Button variante="enlace" onClick={form.cancelarEnvio}>
                  {TEXTOS.cancelar}
                </Button>
              </div>
            )}

            <p className={estilos.recuperacion}>
              <strong>{TEXTOS.olvidasteContrasena}</strong> {TEXTOS.ayudaSoporte}
            </p>
          </form>
        </div>
        <InterruptorDeTema className={estilos.interruptor} />
      </main>
    </div>
  )
}
