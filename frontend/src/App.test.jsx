import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES, TEXTOS } from './constants/messages.js'
import { RESULTADO } from './services/llamarApi.js'
import { listarUsuarios } from './services/recursosService.js'
import { SESIONES, renderApp } from './test/utils.jsx'

vi.mock('./services/recursosService.js', () => ({
  crearUsuario: vi.fn(),
  listarUsuarios: vi.fn(),
}))

const usuarios = [
  {
    id: 1,
    nombreCompleto: 'Carla Rojas',
    correo: 'carla.rojas@innovatech.com.pe',
    rol: 'Administrador',
    activo: true,
  },
  {
    id: 3,
    nombreCompleto: 'Mario Huamán',
    correo: 'mario.huaman@innovatech.com.pe',
    rol: 'ResponsableTecnologia',
    activo: true,
  },
  {
    id: 4,
    nombreCompleto: 'Rosa Chávez',
    correo: 'rosa.chavez@innovatech.com.pe',
    rol: 'ResponsableTecnologia',
    activo: false,
  },
]

beforeEach(() => {
  vi.resetAllMocks()
  listarUsuarios.mockResolvedValue({ tipo: RESULTADO.exito, data: usuarios })
})
afterEach(() => vi.unstubAllGlobals())

const ubicacion = () => screen.getByTestId('ubicacion')

describe('rutas protegidas por sesión', () => {
  it.each(['/usuarios', '/usuarios/nuevo', '/dashboard'])(
    'sin sesión, %s lleva al login',
    async (ruta) => {
      await renderApp(ruta)
      expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
      expect(ubicacion()).toHaveTextContent('/login')
    },
  )

  it('la raíz muestra la landing sin sesión y lleva al inicio del rol con sesión', async () => {
    await renderApp('/')
    expect(ubicacion().textContent).toBe('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Cada equipo tiene un camino',
    )
    cleanup()
    for (const rol of ['administrador', 'responsable', 'colaborador']) {
      await renderApp('/', SESIONES[rol])
      await waitFor(() => expect(ubicacion()).toHaveTextContent('/dashboard'))
      cleanup()
    }
  })

  it('una ruta desconocida sin sesión lleva a la landing', async () => {
    await renderApp('/no-existe')
    await waitFor(() => expect(ubicacion().textContent).toBe('/'))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Cada equipo tiene un camino',
    )
  })

  it('desde la landing, «Iniciar sesión» lleva a /login', async () => {
    await renderApp('/')
    await userEvent.click(screen.getAllByRole('link', { name: 'Iniciar sesión' })[0])
    expect(ubicacion()).toHaveTextContent('/login')
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('una sesión vencida cuenta como sin sesión', async () => {
    await renderApp('/usuarios', {
      ...SESIONES.administrador,
      expiraEn: new Date(Date.now() - 1000).toISOString(),
    })
    expect(ubicacion()).toHaveTextContent('/login')
  })
})

describe('rutas protegidas por rol', () => {
  it.each(['administrador', 'colaborador', 'responsable'])(
    '%s monta Inicio por la ruta real',
    async (rol) => {
      await renderApp('/dashboard', SESIONES[rol])
      expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument()
      cleanup()
    },
  )

  it.each(['colaborador', 'responsable'])('%s no entra a Usuarios (RN-09)', async (rol) => {
    await renderApp('/usuarios', SESIONES[rol])
    expect(
      await screen.findByRole('heading', { name: TEXTOS.sinPermisoTitulo }),
    ).toBeInTheDocument()
    expect(listarUsuarios).not.toHaveBeenCalled()
    cleanup()
  })

  it('el título de la pestaña cambia con la pantalla', async () => {
    await renderApp('/dashboard', SESIONES.administrador)
    await waitFor(() => expect(document.title).toBe('Inicio · TechAsset'))
    cleanup()
    await renderApp('/login')
    await waitFor(() => expect(document.title).toBe('Iniciar sesión · TechAsset'))
  })

  it('una ruta que no existe muestra "No encontramos esa página."', async () => {
    await renderApp('/no-existe', SESIONES.administrador)
    expect(screen.getByRole('heading', { name: 'No encontramos esa página.' })).toBeInTheDocument()
  })
})

describe('listado de Usuarios', () => {
  it('muestra la tabla con el rol legible y el estado con icono y texto', async () => {
    await renderApp('/usuarios', SESIONES.administrador)
    expect(await screen.findByText('carla.rojas@innovatech.com.pe')).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual([
      'Nombre completo',
      'Correo',
      'Rol',
      'Estado',
    ])
    expect(screen.getAllByText('Responsable de Tecnología')).toHaveLength(2)
    expect(screen.getAllByText('Activo')).toHaveLength(2)
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
  })

  it('"Nuevo usuario" lleva al formulario', async () => {
    await renderApp('/usuarios', SESIONES.administrador)
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo usuario' }))
    expect(ubicacion()).toHaveTextContent('/usuarios/nuevo')
    expect(screen.getByRole('heading', { name: 'Registrar usuario' })).toBeInTheDocument()
  })

  it('mientras carga muestra "Cargando…"', async () => {
    listarUsuarios.mockReturnValue(new Promise(() => {}))
    await renderApp('/usuarios', SESIONES.administrador)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
  })

  it.each([
    [RESULTADO.errorConexion, MENSAJES.errorConexion],
    [RESULTADO.errorServidor, MENSAJES.errorServidor],
    [RESULTADO.sinPermiso, MENSAJES.sinPermiso],
  ])('si falla (%s) muestra el mensaje y Reintentar vuelve a cargar', async (tipo, mensaje) => {
    listarUsuarios.mockResolvedValueOnce({ tipo })
    await renderApp('/usuarios', SESIONES.administrador)
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('carla.rojas@innovatech.com.pe')).toBeInTheDocument()
  })

  it('sin registros muestra el texto de estado vacío', async () => {
    listarUsuarios.mockResolvedValue({ tipo: RESULTADO.exito, data: [] })
    await renderApp('/usuarios', SESIONES.administrador)
    expect(await screen.findByText(TEXTOS.sinUsuarios)).toBeInTheDocument()
  })
})

describe('alta de usuario: estado de la cuenta', () => {
  it('la etiqueta dice qué es y el interruptor dice el estado actual, sin repetir «Activo»', async () => {
    await renderApp('/usuarios/nuevo', SESIONES.administrador)
    const interruptor = await screen.findByRole('switch', { name: 'Estado de la cuenta' })
    expect(interruptor).toBeChecked()
    expect(screen.getByText('Activa')).toBeInTheDocument()
    expect(screen.queryByText('Activo')).toBeNull()
    await userEvent.click(interruptor)
    expect(screen.getByText('Inactiva')).toBeInTheDocument()
  })
})

describe('cierre de sesión y sesión vencida', () => {
  it('Cerrar sesión lleva a la landing y borra la sesión', async () => {
    await renderApp('/usuarios', SESIONES.administrador)
    await userEvent.click(await screen.findByRole('button', { name: /Carla Rojas/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
    expect(ubicacion().textContent).toBe('/')
    expect(sessionStorage.length).toBe(0)
    cleanup()
    await renderApp('/usuarios')
    expect(ubicacion()).toHaveTextContent('/login')
  })

  it('si la API responde 401 a una petición con token, cierra la sesión y avisa en el login', async () => {
    listarUsuarios.mockImplementation(async () => {
      const { request } = await import('./services/apiClient.js')
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: false, status: 401, text: () => Promise.resolve('') }),
      )
      await request('/usuarios', { token: 'token-de-Administrador' })
      return { tipo: RESULTADO.noAutorizado }
    })
    await renderApp('/usuarios', SESIONES.administrador)
    await waitFor(() => expect(ubicacion()).toHaveTextContent('/login'))
    expect(await screen.findByText(MENSAJES.sesionTerminada)).toBeInTheDocument()
    expect(sessionStorage.length).toBe(0)
  })
})
