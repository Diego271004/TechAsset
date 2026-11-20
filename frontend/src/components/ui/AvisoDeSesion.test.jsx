import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MENSAJES } from '../../constants/messages.js'
import { AuthProvider, useAuth } from '../../context/AuthContext.jsx'
import RutaProtegida from '../../routes/RutaProtegida.jsx'
import { renovarSesion } from '../../services/authService.js'
import { RESULTADO } from '../../services/llamarApi.js'
import { PREFIJO_BORRADOR, SESION_STORAGE_KEY } from '../../services/sesionStorage.js'
import { SESIONES, iniciarSesionEnPrueba, renderEnRuta } from '../../test/utils.jsx'
import AvisoDeSesion from './AvisoDeSesion.jsx'

vi.mock('../../services/authService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  renovarSesion: vi.fn(),
}))

const DOS_MINUTOS = 'Tu sesión termina en 2 minutos'
const TREINTA_SEGUNDOS = 'Tu sesión termina en 30 segundos'

/** La sesión de Ana que vence dentro de `segundos`. */
const venceEn = (segundos) => ({
  ...SESIONES.colaborador,
  expiraEn: new Date(Date.now() + segundos * 1000).toISOString(),
})

const avanzar = (segundos) => act(async () => void vi.advanceTimersByTime(segundos * 1000))
/** Deja que se resuelvan las promesas pendientes (la respuesta del doble de renovarSesion) y se pinte el resultado. */
const vaciar = () => act(async () => {})
const dialogo = () => screen.queryByRole('alertdialog')
const lector = () => document.querySelector('div[aria-live="polite"].solo-lector')
const sesionGuardada = () => JSON.parse(sessionStorage.getItem(SESION_STORAGE_KEY))

let usuario

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
  })
  // Testing Library solo reconoce los temporizadores falsos de Jest; sin esto su asyncWrapper espera un setTimeout que nunca dispara.
  globalThis.jest = { advanceTimersByTime: (ms) => vi.advanceTimersByTime(ms) }
  usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  // Por defecto, renovar contesta 401 (es lo que pasa en el intento final con el token ya vencido).
  vi.mocked(renovarSesion).mockReset().mockResolvedValue({ tipo: RESULTADO.noAutorizado })
})

afterEach(() => {
  delete globalThis.jest
  vi.useRealTimers()
})

describe('AvisoDeSesion: cuándo aparece', () => {
  it('no aparece mientras falta más de 120 s y aparece justo a los 120 s antes de vencer', async () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(150) })
    expect(dialogo()).toBeNull()

    await avanzar(29)
    expect(dialogo()).toBeNull() // faltan 121 s

    await avanzar(1)
    expect(dialogo()).toBeInTheDocument() // faltan 120 s
  })

  it('si ya faltan menos de 120 s al cargar la pantalla, aparece de inmediato', () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(90) })

    expect(dialogo()).toBeInTheDocument()
  })

  it('sin sesión no hay aviso', () => {
    renderEnRuta(<AvisoDeSesion />)

    expect(dialogo()).toBeNull()
  })

  it('es un alertdialog con título y descripción, y muestra el tiempo restante escrito', () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(105) })

    const aviso = screen.getByRole('alertdialog', { name: 'Tu sesión está por terminar' })
    expect(aviso).toHaveAccessibleDescription(/se cierra sola/)
    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('Tiempo restante: 1 min 45 s')
  })
})

describe('AvisoDeSesion: lo que oye un lector de pantalla', () => {
  it('anuncia «termina en 2 minutos» UNA vez y «30 segundos» más tarde; entre una y otra no cambia', async () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(125) })
    const textosDelLector = [lector().textContent]

    for (let segundo = 0; segundo < 125; segundo += 1) {
      await avanzar(1)
      const actual = lector()?.textContent ?? ''
      if (actual !== textosDelLector.at(-1)) textosDelLector.push(actual)
    }

    // La cuenta regresiva cambió muchas veces, pero el lector solo recibió dos mensajes (antes de ellos, el aviso estaba cerrado).
    expect(textosDelLector.filter(Boolean)).toEqual([DOS_MINUTOS, TREINTA_SEGUNDOS])
    expect(lector()).toHaveAttribute('aria-live', 'polite')
  })

  it('la cuenta regresiva visible se actualiza cada segundo pero está oculta al lector (aria-hidden)', async () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(100) })
    const cuenta = screen.getByTestId('cuenta-regresiva')
    const vistos = new Set([cuenta.textContent])

    for (let i = 0; i < 5; i += 1) {
      await avanzar(1)
      vistos.add(screen.getByTestId('cuenta-regresiva').textContent)
    }

    expect(cuenta).toHaveAttribute('aria-hidden', 'true')
    expect(vistos.size).toBe(6) // seis valores distintos en cinco segundos
  })

  it('cuando quedan pocos segundos lo dice también con texto, no solo con el borde o el color', async () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(60) })
    expect(screen.getByTestId('cuenta-regresiva')).not.toHaveTextContent('Quedan pocos segundos')

    await avanzar(31)

    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('Quedan pocos segundos.')
  })
})

describe('AvisoDeSesion: «Seguir conectado»', () => {
  const sesionRenovada = () => ({
    ...SESIONES.colaborador,
    token: 'token-renovado',
    expiraEn: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  })

  it('renueva la sesión: guarda la nueva, cierra el aviso y se lo dice al lector', async () => {
    vi.mocked(renovarSesion).mockResolvedValue({ tipo: RESULTADO.exito, data: sesionRenovada() })
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(100) })

    await usuario.click(screen.getByRole('button', { name: 'Seguir conectado' }))
    await vaciar()

    expect(renovarSesion).toHaveBeenCalledTimes(1)
    expect(dialogo()).toBeNull()
    expect(sesionGuardada().token).toBe('token-renovado')
    expect(lector()).toHaveTextContent('Tu sesión se renovó.')
  })

  it('tras renovar el aviso vuelve a aparecer 120 s antes del nuevo vencimiento (no queda un temporizador viejo)', async () => {
    vi.mocked(renovarSesion).mockResolvedValue({
      tipo: RESULTADO.exito,
      data: { ...sesionRenovada(), expiraEn: new Date(Date.now() + 300 * 1000).toISOString() },
    })
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(100) })
    await usuario.click(screen.getByRole('button', { name: 'Seguir conectado' }))
    await vaciar()
    expect(dialogo()).toBeNull()

    await avanzar(179)
    expect(dialogo()).toBeNull() // faltan 121 s
    await avanzar(1)
    expect(dialogo()).toBeInTheDocument() // faltan 120 s del nuevo vencimiento
  })

  it('si la API responde 401, la sesión termina y se vuelve al login con el aviso de sesión terminada', async () => {
    const real = (await vi.importActual('../../services/authService.js')).renovarSesion
    vi.mocked(renovarSesion).mockImplementation(real)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    function Login() {
      const { sesionTerminada } = useAuth()
      return <p>{sesionTerminada ? MENSAJES.sesionTerminada : 'Login sin aviso'}</p>
    }
    sessionStorage.clear()
    iniciarSesionEnPrueba(venceEn(100))
    render(
      <MemoryRouter initialEntries={['/panel']}>
        <AuthProvider>
          <Routes>
            <Route element={<RutaProtegida />}>
              <Route path="/panel" element={<p>Panel</p>} />
            </Route>
            <Route path="/login" element={<Login />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    await vaciar() // el aviso se descarga solo en rutas protegidas (carga diferida)

    await usuario.click(screen.getByRole('button', { name: 'Seguir conectado' }))

    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
    expect(sessionStorage.getItem(SESION_STORAGE_KEY)).toBeNull()
    expect(dialogo()).toBeNull()
    vi.unstubAllGlobals()
  })

  it('si falla la red lo dice dentro del aviso y lo deja abierto para reintentar', async () => {
    vi.mocked(renovarSesion).mockResolvedValue({ tipo: RESULTADO.errorConexion })
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(100) })

    await usuario.click(screen.getByRole('button', { name: 'Seguir conectado' }))
    await vaciar()

    expect(screen.getByRole('alert')).toHaveTextContent(MENSAJES.errorConexion)
    expect(dialogo()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seguir conectado' })).toBeEnabled()
  })

  it('al llegar la cuenta a 0 la sesión termina SOLA y se vuelve al login (sin pedir nada a la API: el token ya venció)', async () => {
    const pedir = vi.fn().mockResolvedValue(new Response('{}', { status: 401 }))
    vi.stubGlobal('fetch', pedir)
    function Login() {
      const { sesionTerminada } = useAuth()
      return <p>{sesionTerminada ? MENSAJES.sesionTerminada : 'Login sin aviso'}</p>
    }
    sessionStorage.clear()
    iniciarSesionEnPrueba(venceEn(100))
    render(
      <MemoryRouter initialEntries={['/panel']}>
        <AuthProvider>
          <Routes>
            <Route element={<RutaProtegida />}>
              <Route path="/panel" element={<p>Panel</p>} />
            </Route>
            <Route path="/login" element={<Login />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    await vaciar() // el aviso se descarga solo en rutas protegidas (carga diferida)

    await avanzar(99)
    expect(screen.getByText('Panel')).toBeInTheDocument()
    await avanzar(2)
    await vaciar()

    // Antes: la última renovación salía sin token, el cliente HTTP no avisaba de ese 401 y el usuario se quedaba con el aviso en 0.
    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
    expect(sessionStorage.getItem(SESION_STORAGE_KEY)).toBeNull()
    expect(dialogo()).toBeNull()
    expect(renovarSesion).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})

describe('AvisoDeSesion: «Cerrar sesión» y el foco', () => {
  it('cerrar sesión a voluntad termina la sesión, borra los borradores y ya no hay aviso', async () => {
    sessionStorage.clear()
    iniciarSesionEnPrueba(venceEn(100))
    sessionStorage.setItem(`${PREFIJO_BORRADOR}/usuarios/nuevo`, '{"valores":{}}')
    render(
      <MemoryRouter initialEntries={['/panel']}>
        <AuthProvider>
          <Routes>
            <Route element={<RutaProtegida />}>
              <Route path="/panel" element={<p>Panel</p>} />
            </Route>
            <Route path="/" element={<p>Landing</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    await vaciar()

    await usuario.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(screen.getByText('Landing')).toBeInTheDocument() // salida voluntaria: a la portada, sin aviso de sesión terminada
    expect(dialogo()).toBeNull()
    expect(sessionStorage.getItem(SESION_STORAGE_KEY)).toBeNull()
    expect(sessionStorage.getItem(`${PREFIJO_BORRADOR}/usuarios/nuevo`)).toBeNull()
  })

  it('el foco entra en «Seguir conectado», queda atrapado con Tab y Mayús+Tab, y al cerrarse vuelve a donde estaba', async () => {
    vi.mocked(renovarSesion).mockResolvedValue({
      tipo: RESULTADO.exito,
      data: { ...SESIONES.colaborador, expiraEn: new Date(Date.now() + 3600 * 1000).toISOString() },
    })
    renderEnRuta(
      <>
        <button type="button">Antes del aviso</button>
        <AvisoDeSesion />
      </>,
      { sesionInicial: venceEn(150) },
    )
    const antes = screen.getByRole('button', { name: 'Antes del aviso' })
    antes.focus()

    await avanzar(30) // aparece el aviso
    const seguir = screen.getByRole('button', { name: 'Seguir conectado' })
    const cerrar = screen.getByRole('button', { name: 'Cerrar sesión' })
    expect(seguir).toHaveFocus()

    await usuario.tab()
    expect(cerrar).toHaveFocus()
    await usuario.tab() // desde el último, vuelve al primero: no sale del aviso
    expect(seguir).toHaveFocus()
    await usuario.tab({ shift: true }) // desde el primero, va al último
    expect(cerrar).toHaveFocus()

    await usuario.tab({ shift: true })
    await usuario.keyboard('{Enter}') // «Seguir conectado» con el teclado
    await vaciar()
    expect(dialogo()).toBeNull()
    expect(antes).toHaveFocus()
  })

  it('Escape no cierra el aviso: hay que elegir, porque el tiempo sigue corriendo', async () => {
    renderEnRuta(<AvisoDeSesion />, { sesionInicial: venceEn(100) })

    await usuario.keyboard('{Escape}')

    expect(dialogo()).toBeInTheDocument()
  })
})

describe('RutaProtegida monta el aviso', () => {
  it('con sesión por vencer, la pantalla protegida sigue visible y el aviso aparece', async () => {
    sessionStorage.clear()
    iniciarSesionEnPrueba(venceEn(100))
    render(
      <MemoryRouter initialEntries={['/panel']}>
        <AuthProvider>
          <Routes>
            <Route element={<RutaProtegida />}>
              <Route path="/panel" element={<p>Panel protegido</p>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await vaciar()

    expect(screen.getByText('Panel protegido')).toBeInTheDocument()
    expect(dialogo()).toBeInTheDocument()
  })
})
