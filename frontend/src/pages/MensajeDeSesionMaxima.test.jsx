import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MENSAJES, MENSAJES_DE_SESION } from '../constants/messages.js'
import { AuthProvider } from '../context/AuthContext.jsx'
import RutaProtegida from '../routes/RutaProtegida.jsx'
import { registrarSesionExpirada, request } from '../services/apiClient.js'
import { renovarSesion } from '../services/authService.js'
import { SESIONES, iniciarSesionEnPrueba } from '../test/utils.jsx'
import LoginPage from './LoginPage.jsx'

const respuesta = (status, cuerpo) =>
  new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status })

/** Una pantalla protegida con un botón que renueva la sesión, y el login real al que se vuelve cuando la sesión termina. */
function Panel() {
  return (
    <button type="button" onClick={() => renovarSesion()}>
      Renovar ahora
    </button>
  )
}

function abrirPanel() {
  sessionStorage.clear()
  iniciarSesionEnPrueba(SESIONES.colaborador)
  return render(
    <MemoryRouter initialEntries={['/panel']}>
      <AuthProvider>
        <Routes>
          <Route element={<RutaProtegida />}>
            <Route path="/panel" element={<Panel />} />
          </Route>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => sessionStorage.clear())
afterEach(() => {
  vi.unstubAllGlobals()
  registrarSesionExpirada(null)
})

describe('el login muestra por qué terminó la sesión', () => {
  it('si /renovar responde 401 con el mensaje de duración máxima, el login muestra ESE texto y no el genérico', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuesta(401, { mensaje: MENSAJES_DE_SESION.sesionMaxima })),
    )
    abrirPanel()

    await userEvent.click(screen.getByRole('button', { name: 'Renovar ahora' }))

    expect(await screen.findByText(MENSAJES_DE_SESION.sesionMaxima)).toBeInTheDocument()
    expect(screen.queryByText(MENSAJES.sesionTerminada)).not.toBeInTheDocument()
  })

  it('con el 401 genérico (sesión terminada) el login sigue diciendo «Tu sesión terminó»', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuesta(401, { mensaje: MENSAJES.sesionTerminada })),
    )
    abrirPanel()

    await userEvent.click(screen.getByRole('button', { name: 'Renovar ahora' }))

    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
    expect(screen.queryByText(MENSAJES_DE_SESION.sesionMaxima)).not.toBeInTheDocument()
  })

  it('un texto que no es de la fuente única de mensajes se ignora: el login usa el genérico', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuesta(401, { mensaje: 'Texto cualquiera del servidor' })),
    )
    abrirPanel()

    await userEvent.click(screen.getByRole('button', { name: 'Renovar ahora' }))

    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
    expect(screen.queryByText('Texto cualquiera del servidor')).not.toBeInTheDocument()
  })

  it('un 401 sin cuerpo tampoco rompe nada: login con el aviso genérico', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(401)))
    abrirPanel()

    await userEvent.click(screen.getByRole('button', { name: 'Renovar ahora' }))

    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
  })

  it('volver a iniciar sesión limpia el motivo: el siguiente fin de sesión no arrastra el mensaje anterior', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuesta(401, { mensaje: MENSAJES_DE_SESION.sesionMaxima })),
    )
    const primera = abrirPanel()
    await userEvent.click(screen.getByRole('button', { name: 'Renovar ahora' }))
    await screen.findByText(MENSAJES_DE_SESION.sesionMaxima)
    primera.unmount()

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuesta(401, { mensaje: MENSAJES.sesionTerminada })),
    )
    abrirPanel()
    await userEvent.click(screen.getByRole('button', { name: 'Renovar ahora' }))

    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
  })
})

describe('apiClient.request avisa a la sesión con el mensaje del 401', () => {
  it('pasa el mensaje del cuerpo solo cuando la petición llevaba token', async () => {
    const alExpirar = vi.fn()
    registrarSesionExpirada(alExpirar)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(respuesta(401, { mensaje: 'M' }))),
    )

    await request('/x', { token: 't' })
    expect(alExpirar).toHaveBeenCalledWith('M')

    alExpirar.mockClear()
    await request('/x') // sin token (por ejemplo el login): no avisa a la sesión
    expect(alExpirar).not.toHaveBeenCalled()
  })
})
