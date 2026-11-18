import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { RESULTADO } from '../services/llamarApi.js'
import { actualizarUsuario, crearUsuario, obtenerUsuario } from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import {
  conflicto,
  errorDe,
  escribir,
  exito,
  invalido,
  peticionPendiente,
  pulsar,
} from '../test/formularios.js'
import UsuarioFormPage from './UsuarioFormPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  crearUsuario: vi.fn(),
  actualizarUsuario: vi.fn(),
  obtenerUsuario: vi.fn(),
}))

const ID = '2f6d8c1e-3b4a-4c5d-8e9f-0a1b2c3d4e5f'
const CLAVE = 'Clave#12345'

const nuevo = () =>
  renderEnRuta(<UsuarioFormPage />, {
    ruta: '/usuarios/nuevo',
    sesionInicial: SESIONES.administrador,
  })
const editar = () =>
  renderEnRuta(<UsuarioFormPage />, {
    ruta: `/usuarios/${ID}/editar`,
    rutaDelElemento: '/usuarios/:id/editar',
    sesionInicial: SESIONES.administrador,
  })

async function llenar({ correo = ' Rosa.Chavez@Innovatech.com.pe ' } = {}) {
  await escribir('Nombres', ' Rosa ')
  await escribir('Apellidos', 'Chávez')
  await escribir('Correo institucional', correo)
  await escribir('Área', 'Ventas')
  await userEvent.selectOptions(screen.getByLabelText('Rol'), 'Colaborador')
  await escribir('Contraseña inicial', CLAVE)
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('Usuario: registrar', () => {
  it('muestra los campos del contrato nuevo y el generador de contraseñas', () => {
    nuevo()
    for (const etiqueta of ['Nombres', 'Apellidos', 'Correo institucional', 'Área', 'Rol'])
      expect(screen.getByLabelText(etiqueta)).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Estado de la cuenta' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Generar contraseña segura' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre completo')).toBeNull()
  })

  it('vacío: un mensaje junto a cada campo, con icono, el foco en el primero y sin llamar a la API', async () => {
    nuevo()
    await pulsar('Registrar usuario')

    const esperados = {
      Nombres: MENSAJES.nombresVacios,
      Apellidos: MENSAJES.apellidosVacios,
      'Correo institucional': MENSAJES.correoUsuarioVacio,
      Área: MENSAJES.areaVacia,
      Rol: MENSAJES.rolVacio,
      'Contraseña inicial': MENSAJES.contrasenaInicialVacia,
    }
    for (const [etiqueta, mensaje] of Object.entries(esperados)) {
      const error = errorDe(etiqueta)
      expect(error, etiqueta).toHaveTextContent(mensaje)
      expect(error.querySelector('svg'), `${etiqueta} lleva icono`).not.toBeNull()
    }
    expect(screen.getByLabelText('Nombres')).toHaveFocus()
    expect(crearUsuario).not.toHaveBeenCalled()
  })

  it('inválido: correo de otro dominio y contraseña que no cumple', async () => {
    nuevo()
    await llenar({ correo: 'rosa@gmail.com' })
    await userEvent.clear(screen.getByLabelText('Contraseña inicial'))
    await userEvent.type(screen.getByLabelText('Contraseña inicial'), 'corta')
    await pulsar('Registrar usuario')

    expect(errorDe('Correo institucional')).toHaveTextContent(
      'Usa tu correo institucional (termina en @innovatech.com.pe).',
    )
    expect(errorDe('Contraseña inicial')).toHaveTextContent(MENSAJES.contrasenaInicialRequisitos)
    expect(screen.getByLabelText('Correo institucional')).toHaveFocus()
    expect(crearUsuario).not.toHaveBeenCalled()
  })

  it('éxito: envía los datos recortados y normalizados y vuelve al listado con el aviso', async () => {
    crearUsuario.mockResolvedValue(exito({ id: ID }))
    nuevo()
    await llenar()
    await pulsar('Registrar usuario')

    await waitFor(() => expect(crearUsuario).toHaveBeenCalledTimes(1))
    expect(crearUsuario.mock.calls[0][0]).toEqual({
      nombres: 'Rosa',
      apellidos: 'Chávez',
      correo: 'rosa.chavez@innovatech.com.pe',
      area: 'Ventas',
      rol: 'Colaborador',
      habilitado: true,
      contrasena: CLAVE,
    })
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/usuarios'))
    expect(screen.getByTestId('ubicacion').dataset.state).toContain(MENSAJES.usuarioRegistrado)
  })

  it('409 (RN-08): «Ese correo ya está registrado» junto al campo del correo y con el foco ahí', async () => {
    crearUsuario.mockResolvedValue(conflicto(MENSAJES.correoYaRegistrado, 'RN-08', 'correo'))
    nuevo()
    await llenar()
    await pulsar('Registrar usuario')

    expect(await screen.findByText(MENSAJES.correoYaRegistrado)).toBeInTheDocument()
    expect(errorDe('Correo institucional')).toHaveTextContent(MENSAJES.correoYaRegistrado)
    expect(screen.getByLabelText('Correo institucional')).toHaveFocus()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('400 del servidor: cada mensaje va a su campo', async () => {
    crearUsuario.mockResolvedValue(
      invalido({ area: MENSAJES.areaDemasiadoLarga, rol: MENSAJES.rolInvalido }),
    )
    nuevo()
    await llenar()
    await pulsar('Registrar usuario')

    expect(await screen.findByText(MENSAJES.areaDemasiadoLarga)).toBeInTheDocument()
    expect(errorDe('Rol')).toHaveTextContent(MENSAJES.rolInvalido)
    expect(screen.getByLabelText('Área')).toHaveFocus()
  })

  it('sin permiso (403): avisa arriba del formulario y conserva lo escrito', async () => {
    crearUsuario.mockResolvedValue({ tipo: RESULTADO.sinPermiso })
    nuevo()
    await llenar()
    await pulsar('Registrar usuario')

    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJES.sinPermiso)
    expect(screen.getByLabelText('Nombres')).toHaveValue(' Rosa ')
  })

  it('procesando: un doble clic envía una sola vez y el botón avisa «Guardando…»', async () => {
    const resolver = peticionPendiente(crearUsuario)
    nuevo()
    await llenar()
    const boton = screen.getByRole('button', { name: 'Registrar usuario' })
    await userEvent.dblClick(boton)

    expect(crearUsuario).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Guardando…' })).toHaveAttribute('aria-busy', 'true')
    resolver(exito({ id: ID }))
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/usuarios'))
  })

  it('solo con el teclado: Tab entre los campos y Enter envía', async () => {
    crearUsuario.mockResolvedValue(exito({ id: ID }))
    nuevo()
    await userEvent.click(screen.getByLabelText('Nombres'))
    await userEvent.keyboard('Rosa{Tab}Chávez{Tab}rosa.chavez@innovatech.com.pe{Tab}Ventas{Tab}')
    await userEvent.selectOptions(screen.getByLabelText('Rol'), 'Colaborador')
    screen.getByLabelText('Contraseña inicial').focus()
    await userEvent.keyboard(`${CLAVE}{Enter}`)

    await waitFor(() => expect(crearUsuario).toHaveBeenCalledTimes(1))
    expect(crearUsuario.mock.calls[0][0]).toMatchObject({ nombres: 'Rosa', area: 'Ventas' })
  })

  it('«Generar contraseña segura» rellena una contraseña que cumple la política', async () => {
    nuevo()
    await pulsar('Generar contraseña segura')
    const clave = screen.getByLabelText('Contraseña inicial').value

    expect(clave).toHaveLength(16)
    expect(clave).toMatch(/\p{L}/u)
    expect(clave).toMatch(/\p{Nd}/u)
  })
})

describe('Usuario: editar', () => {
  const usuario = {
    id: ID,
    nombres: 'Rosa',
    apellidos: 'Chávez',
    correo: 'rosa.chavez@innovatech.com.pe',
    area: 'Ventas',
    rol: 'Colaborador',
    habilitado: true,
  }

  it('carga el usuario, deja el correo de solo lectura y no pide contraseña', async () => {
    obtenerUsuario.mockResolvedValue(exito(usuario))
    editar()

    expect(await screen.findByLabelText('Nombres')).toHaveValue('Rosa')
    expect(screen.getByLabelText('Correo institucional')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Correo institucional')).toHaveValue(usuario.correo)
    expect(screen.queryByLabelText('Contraseña inicial')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Editar usuario' })).toBeInTheDocument()
  })

  it('guarda solo los datos editables y vuelve al listado', async () => {
    obtenerUsuario.mockResolvedValue(exito(usuario))
    actualizarUsuario.mockResolvedValue(exito(usuario))
    editar()
    await userEvent.clear(await screen.findByLabelText('Área'))
    await userEvent.type(screen.getByLabelText('Área'), 'Finanzas')
    await pulsar('Guardar cambios')

    await waitFor(() => expect(actualizarUsuario).toHaveBeenCalledTimes(1))
    expect(actualizarUsuario.mock.calls[0].slice(0, 2)).toEqual([
      ID,
      { nombres: 'Rosa', apellidos: 'Chávez', area: 'Finanzas', rol: 'Colaborador' },
    ])
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/usuarios'))
  })

  it('campo vacío al editar: el mismo mensaje y no se envía', async () => {
    obtenerUsuario.mockResolvedValue(exito(usuario))
    editar()
    await userEvent.clear(await screen.findByLabelText('Apellidos'))
    await pulsar('Guardar cambios')

    expect(errorDe('Apellidos')).toHaveTextContent(MENSAJES.apellidosVacios)
    expect(actualizarUsuario).not.toHaveBeenCalled()
  })

  it('si no carga, muestra el error y «Reintentar» vuelve a pedirlo', async () => {
    obtenerUsuario.mockResolvedValueOnce({ tipo: RESULTADO.errorServidor })
    obtenerUsuario.mockResolvedValue(exito(usuario))
    editar()

    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJES.errorServidor)
    await pulsar('Reintentar')
    expect(await screen.findByLabelText('Nombres')).toHaveValue('Rosa')
  })
})

describe('Usuario: salir del formulario (refinamiento, hallazgos H1 y H2)', () => {
  it('avisa arriba que todos los campos son obligatorios', () => {
    nuevo()
    expect(screen.getByText(TEXTOS.todosObligatorios)).toBeInTheDocument()
  })

  it('sin cambios, «Volver» sale directo, sin preguntar', async () => {
    nuevo()
    await pulsar('Volver')

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/usuarios')
  })

  it('con cambios, «Volver» pregunta; «Seguir editando» conserva lo escrito y «Salir sin guardar» sale', async () => {
    nuevo()
    await escribir('Nombres', 'Rosa')
    await pulsar('Volver')

    expect(screen.getByRole('dialog', { name: TEXTOS.salirSinGuardarTitulo })).toBeInTheDocument()
    await pulsar(TEXTOS.seguirEditando)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByLabelText('Nombres')).toHaveValue('Rosa')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/usuarios/nuevo')

    await pulsar('Volver')
    await pulsar(TEXTOS.salirSinGuardar)
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/usuarios')
    expect(screen.getByTestId('ubicacion')).not.toHaveTextContent('/usuarios/nuevo')
  })

  it('al editar, solo cuenta como cambio lo que difiere del usuario cargado', async () => {
    obtenerUsuario.mockResolvedValue(
      exito({
        id: ID,
        nombres: 'Rosa',
        apellidos: 'Chávez',
        correo: 'rosa@innovatech.com.pe',
        area: 'Ventas',
        rol: 'Colaborador',
        habilitado: true,
      }),
    )
    editar()
    await screen.findByDisplayValue('Rosa')
    await pulsar('Volver')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
