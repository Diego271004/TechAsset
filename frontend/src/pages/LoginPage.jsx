import { useCallback, useState } from 'react'
import { Navigate } from 'react-router-dom'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import Button from '../components/ui/Button.jsx'
import IconoCategoria from '../components/ui/IconoCategoria.jsx'
import InterruptorDeTema from '../components/ui/InterruptorDeTema.jsx'
import Marca from '../components/ui/Marca.jsx'
import MarcaAnimada from '../components/ui/MarcaAnimada.jsx'
import PasswordInput from '../components/ui/PasswordInput.jsx'
import SelectorDeLetra from '../components/ui/SelectorDeLetra.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { RUTA_INICIAL_POR_ROL } from '../constants/navegacion.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useLoginForm } from '../hooks/useLoginForm.js'
import { useMovimientoReducido } from '../hooks/useTemaDeLaPagina.js'
import { validarCorreo } from '../utils/validators.js'
import estilos from './LoginPage.module.css'

const CATEGORIAS_DEL_PANEL = [
  { id: 'laptop', texto: TEXTOS.loginLaptops },
  { id: 'monitor', texto: TEXTOS.loginMonitores },
  { id: 'red', texto: TEXTOS.loginRed },
]

export default function LoginPage({ duracionEscaneo = 450 }) {
  const { sesion, sesionTerminada, mensajeDeSesion } = useAuth()
  const reducedMotion = useMovimientoReducido()
  const [escaneando, setEscaneando] = useState(false)

  const alEntrar = useCallback(async () => {
    if (!reducedMotion && duracionEscaneo > 0) {
      setEscaneando(true)
      await new Promise((resolver) => setTimeout(resolver, duracionEscaneo))
    }
  }, [duracionEscaneo, reducedMotion])

  const form = useLoginForm({ alEntrar })

  if (sesion) return <Navigate to={RUTA_INICIAL_POR_ROL[sesion.rol] ?? '/'} replace />

  const { enviando } = form
  const correoEsValido = Boolean(form.valores.correo && validarCorreo(form.valores.correo) === null)

  return (
    <div className={estilos.pagina}>
      <main className={estilos.contenido}>
        <div className={estilos.preferencias}>
          <SelectorDeLetra />
          <InterruptorDeTema />
        </div>
        <div className={estilos.zonaTarjeta}>
          <div className={estilos.tarjeta}>
            <span className={estilos.logo}>
              <Marca tamano={56} />
            </span>
            <form className={estilos.formulario} onSubmit={form.handleSubmit} noValidate>
              <h1>{TEXTOS.tituloLogin}</h1>
              <p className={estilos.subtitulo}>{TEXTOS.subtituloLogin}</p>

              {sesionTerminada && !form.alerta && (
                <AlertMessage tipo="info">
                  {mensajeDeSesion ?? MENSAJES.sesionTerminada}
                </AlertMessage>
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
                <Button
                  tipo="submit"
                  cargando={enviando}
                  textoCarga={TEXTOS.verificandoCredenciales}
                >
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
        </div>
      </main>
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
        <div className={estilos.marcaAnimada}>
          <MarcaAnimada
            tamano={180}
            fondo="oscuro"
            decorativa
            reaccion={correoEsValido}
            escaneando={escaneando}
          />
        </div>
      </aside>
    </div>
  )
}
