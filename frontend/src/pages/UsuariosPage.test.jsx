import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_USUARIO } from '../constants/textosEntrada.js'
import { cambiarEstadoUsuario, listarUsuarios } from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import { conflicto, exito, pagina, peticionPendiente, pulsar } from '../test/formularios.js'
import UsuariosPage from './UsuariosPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarUsuarios: vi.fn(),
  cambiarEstadoUsuario: vi.fn(),
}))

const unUsuario = (id, nombres, apellidos, rol, habilitado = true) => ({
  id,
  nombres,
  apellidos,
  nombreCompleto: `${nombres} ${apellidos}`,
  correo: `${nombres.toLowerCase()}@innovatech.com.pe`,
  area: 'Tecnología',
  rol,
  habilitado,
})
const YO = SESIONES.administrador.usuarioId
const USUARIOS = [
  unUsuario(YO, 'Carla', 'Rojas', 'Administrador'),
  unUsuario('a2222222-2222-4222-8222-222222222222', 'Jorge', 'Paredes', 'Administrador'),
  unUsuario('b3333333-3333-4333-8333-333333333333', 'Ana', 'Torres', 'Colaborador'),
  unUsuario('c4444444-4444-4444-8444-444444444444', 'Miguel', 'Soto', 'Colaborador', false),
]

const montar = () =>
  renderEnRuta(<UsuariosPage />, { ruta: '/usuarios', sesionInicial: SESIONES.administrador })

/** El listado normal devuelve todos; la consulta «Administradores habilitados» devuelve el total que se indique. */
function responderListado({ administradoresHabilitados = 2 } = {}) {
  listarUsuarios.mockImplementation(async (filtro) =>
    filtro?.rol === 'Administrador' && filtro.habilitado === true
      ? exito(pagina(USUARIOS.slice(0, 1), administradoresHabilitados))
      : exito(pagina(USUARIOS)),
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  responderListado()
})

describe('Usuarios: deshabilitar y habilitar (RN-09)', () => {
  it('no ofrece deshabilitar la propia cuenta y lo explica', async () => {
    montar()
    await screen.findByText('Carla Rojas')

    expect(screen.queryByRole('button', { name: /Deshabilitar a Carla Rojas/ })).toBeNull()
    expect(screen.getByText(TEXTOS_USUARIO.noPuedesDeshabilitarte)).toBeInTheDocument()
  })

  it('deshabilitar pide confirmación y dice qué va a pasar', async () => {
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Deshabilitar a Ana Torres' }))

    const modal = screen.getByRole('dialog', {
      name: TEXTOS_USUARIO.tituloDeshabilitar('Ana Torres'),
    })
    for (const linea of TEXTOS_USUARIO.resumenDeshabilitar('Ana Torres'))
      expect(within(modal).getByText(linea)).toBeInTheDocument()
    expect(cambiarEstadoUsuario).not.toHaveBeenCalled()
  })

  it('«Volver» y Escape cierran el modal sin cambiar nada', async () => {
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Deshabilitar a Ana Torres' }))
    await pulsar('Volver')
    expect(screen.queryByRole('dialog')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Deshabilitar a Ana Torres' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(cambiarEstadoUsuario).not.toHaveBeenCalled()
  })

  it('confirmar deshabilita, avisa y vuelve a cargar la lista', async () => {
    cambiarEstadoUsuario.mockResolvedValue(exito({}))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Deshabilitar a Ana Torres' }))
    const llamadasAntes = listarUsuarios.mock.calls.length
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Deshabilitar' }),
    )

    await waitFor(() =>
      expect(cambiarEstadoUsuario).toHaveBeenCalledWith(
        'b3333333-3333-4333-8333-333333333333',
        false,
      ),
    )
    expect(await screen.findByText(TEXTOS_USUARIO.usuarioDeshabilitado)).toBeInTheDocument()
    await waitFor(() => expect(listarUsuarios.mock.calls.length).toBeGreaterThan(llamadasAntes))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('procesando: un doble clic en confirmar deshabilita una sola vez', async () => {
    const resolver = peticionPendiente(cambiarEstadoUsuario)
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Deshabilitar a Ana Torres' }))
    await userEvent.dblClick(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Deshabilitar' }),
    )

    expect(cambiarEstadoUsuario).toHaveBeenCalledTimes(1)
    resolver(exito({}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('el último Administrador habilitado no se puede deshabilitar: el modal lo explica y no deja confirmar', async () => {
    responderListado({ administradoresHabilitados: 1 })
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Deshabilitar a Jorge Paredes' }),
    )

    const modal = await screen.findByRole('dialog')
    expect(within(modal).getByText(MENSAJES.ultimoAdministradorActivo)).toBeInTheDocument()
    expect(within(modal).getByRole('button', { name: 'Deshabilitar' })).toBeDisabled()
  })

  it('con otro Administrador habilitado, deshabilitar a un Administrador sí se permite', async () => {
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Deshabilitar a Jorge Paredes' }),
    )

    const modal = await screen.findByRole('dialog')
    expect(within(modal).queryByText(MENSAJES.ultimoAdministradorActivo)).toBeNull()
    expect(within(modal).getByRole('button', { name: 'Deshabilitar' })).toBeEnabled()
  })

  it('si el servidor rechaza (409), el modal sigue abierto con el mensaje', async () => {
    cambiarEstadoUsuario.mockResolvedValue(conflicto(MENSAJES.ultimoAdministradorActivo, 'RN-09'))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Deshabilitar a Ana Torres' }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Deshabilitar' }),
    )

    const modal = await screen.findByRole('dialog')
    expect(await within(modal).findByRole('alert')).toHaveTextContent(
      MENSAJES.ultimoAdministradorActivo,
    )
    expect(within(modal).getByRole('button', { name: 'Deshabilitar' })).toBeEnabled()
  })

  it('habilitar a un usuario deshabilitado usa el mismo modal con otro texto', async () => {
    cambiarEstadoUsuario.mockResolvedValue(exito({}))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Habilitar a Miguel Soto' }))

    const modal = screen.getByRole('dialog', {
      name: TEXTOS_USUARIO.tituloHabilitar('Miguel Soto'),
    })
    await userEvent.click(within(modal).getByRole('button', { name: 'Habilitar' }))
    await waitFor(() =>
      expect(cambiarEstadoUsuario).toHaveBeenCalledWith(
        'c4444444-4444-4444-8444-444444444444',
        true,
      ),
    )
  })
})

describe('Usuarios: búsqueda y filtros en el servidor', () => {
  it('escribir en el buscador consulta con el texto tras una pausa y vuelve a la página 1', async () => {
    montar()
    await screen.findByText('Ana Torres')
    await userEvent.type(screen.getByLabelText('Buscar usuarios'), 'ana')

    await waitFor(() =>
      expect(listarUsuarios).toHaveBeenLastCalledWith(
        expect.objectContaining({ texto: 'ana', pagina: 1 }),
      ),
    )
  })

  it('los filtros de rol y estado se envían al servidor', async () => {
    montar()
    await screen.findByText('Ana Torres')
    await userEvent.selectOptions(screen.getByLabelText('Rol'), 'Colaborador')
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'false')

    await waitFor(() =>
      expect(listarUsuarios).toHaveBeenLastCalledWith(
        expect.objectContaining({ rol: 'Colaborador', habilitado: 'false' }),
      ),
    )
  })
})
