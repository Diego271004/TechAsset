import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { actualizarEquipo, crearEquipo, obtenerEquipo } from '../services/recursosService.js'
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
import EquipoFormPage from './EquipoFormPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  crearEquipo: vi.fn(),
  actualizarEquipo: vi.fn(),
  obtenerEquipo: vi.fn(),
}))

const ID = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d'

const nuevo = (sesion = SESIONES.responsable) =>
  renderEnRuta(<EquipoFormPage />, { ruta: '/equipos/nuevo', sesionInicial: sesion })
const editar = () =>
  renderEnRuta(<EquipoFormPage />, {
    ruta: `/equipos/${ID}/editar`,
    rutaDelElemento: '/equipos/:id/editar',
    sesionInicial: SESIONES.responsable,
  })

async function llenar(codigo = ' inv-0042 ') {
  await escribir('Código patrimonial', codigo)
  await escribir('Nombre del equipo', ' Laptop Latitude ')
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Laptops')
  await escribir('Marca', 'Dell')
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('Equipo: registrar', () => {
  it('muestra el formato y un ejemplo del código, la ayuda ilustrada y el estado inicial', () => {
    nuevo()
    expect(screen.getByLabelText('Código patrimonial')).toHaveAccessibleDescription(
      TEXTOS_EQUIPO.ayudaCodigo,
    )
    expect(screen.getByText(/está en la etiqueta pegada al equipo/)).toBeInTheDocument()
    expect(screen.getByText(TEXTOS_EQUIPO.etiquetaEstadoInicial)).toBeInTheDocument()
    expect(screen.getByText(TEXTOS_EQUIPO.ayudaEstadoInicial)).toBeInTheDocument()
  })

  it('la categoría ofrece exactamente las 7 del caso', () => {
    nuevo()
    const opciones = [...screen.getByLabelText('Categoría').querySelectorAll('option')].map(
      (opcion) => opcion.textContent,
    )
    expect(opciones).toEqual([
      'Selecciona…',
      'Laptops',
      'PCs de escritorio',
      'Monitores',
      'Impresoras',
      'Tablets',
      'Proyectores',
      'Equipos de red',
    ])
  })

  it('vacío: un mensaje junto a cada campo, con icono, el foco en el primero y sin llamar a la API', async () => {
    nuevo()
    await pulsar('Registrar equipo')

    const esperados = {
      'Código patrimonial': MENSAJES.codigoPatrimonialVacio,
      'Nombre del equipo': MENSAJES.equipoNombreVacio,
      Categoría: MENSAJES.categoriaVacia,
      Marca: MENSAJES.marcaVacia,
    }
    for (const [etiqueta, mensaje] of Object.entries(esperados)) {
      expect(errorDe(etiqueta), etiqueta).toHaveTextContent(mensaje)
      expect(errorDe(etiqueta).querySelector('svg')).not.toBeNull()
    }
    expect(screen.getByLabelText('Código patrimonial')).toHaveFocus()
    expect(crearEquipo).not.toHaveBeenCalled()
  })

  it('código con espacios: el mismo mensaje del backend y el foco en el código', async () => {
    nuevo()
    await llenar('INV 0042')
    await pulsar('Registrar equipo')

    expect(errorDe('Código patrimonial')).toHaveTextContent(MENSAJES.codigoPatrimonialInvalido)
    expect(screen.getByLabelText('Código patrimonial')).toHaveFocus()
    expect(crearEquipo).not.toHaveBeenCalled()
  })

  it('éxito: normaliza el código a mayúsculas y vuelve al inventario con el aviso', async () => {
    crearEquipo.mockResolvedValue(exito({ id: ID }))
    nuevo()
    await llenar()
    await pulsar('Registrar equipo')

    await waitFor(() => expect(crearEquipo).toHaveBeenCalledTimes(1))
    expect(crearEquipo.mock.calls[0][0]).toEqual({
      codigoPatrimonial: 'INV-0042',
      nombre: 'Laptop Latitude',
      categoria: 'Laptops',
      marca: 'Dell',
    })
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/equipos'))
    expect(screen.getByTestId('ubicacion').dataset.state).toContain(TEXTOS_EQUIPO.equipoRegistrado)
  })

  it('409 (RN-07): «Ese código patrimonial ya está registrado» junto al campo y con el foco ahí', async () => {
    crearEquipo.mockResolvedValue(
      conflicto(MENSAJES.codigoPatrimonialYaRegistrado, 'RN-07', 'codigoPatrimonial'),
    )
    nuevo()
    await llenar()
    await pulsar('Registrar equipo')

    expect(await screen.findByText(MENSAJES.codigoPatrimonialYaRegistrado)).toBeInTheDocument()
    expect(errorDe('Código patrimonial')).toHaveTextContent(MENSAJES.codigoPatrimonialYaRegistrado)
    expect(screen.getByLabelText('Código patrimonial')).toHaveFocus()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('400 del servidor: el mensaje va al campo de la categoría', async () => {
    crearEquipo.mockResolvedValue(invalido({ categoria: MENSAJES.categoriaInvalida }))
    nuevo()
    await llenar()
    await pulsar('Registrar equipo')

    expect(await screen.findByText(MENSAJES.categoriaInvalida)).toBeInTheDocument()
    expect(screen.getByLabelText('Categoría')).toHaveFocus()
  })

  it('procesando: un doble clic envía una sola vez', async () => {
    const resolver = peticionPendiente(crearEquipo)
    nuevo()
    await llenar()
    await userEvent.dblClick(screen.getByRole('button', { name: 'Registrar equipo' }))

    expect(crearEquipo).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeInTheDocument()
    resolver(exito({ id: ID }))
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/equipos'))
  })

  it('solo con el teclado: se completa con Tab y Enter envía', async () => {
    crearEquipo.mockResolvedValue(exito({ id: ID }))
    nuevo()
    await userEvent.click(screen.getByLabelText('Código patrimonial'))
    await userEvent.keyboard('INV-0042{Tab}Laptop Latitude{Tab}')
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Laptops')
    screen.getByLabelText('Marca').focus()
    await userEvent.keyboard('Dell{Enter}')

    await waitFor(() => expect(crearEquipo).toHaveBeenCalledTimes(1))
  })
})

describe('Equipo: editar', () => {
  const equipo = {
    id: ID,
    codigoPatrimonial: 'INV-0042',
    nombre: 'Laptop Latitude',
    categoria: 'Laptops',
    marca: 'Dell',
    estado: 'Disponible',
  }

  it('el código patrimonial es de solo lectura y no hay estado inicial', async () => {
    obtenerEquipo.mockResolvedValue(exito(equipo))
    editar()

    expect(await screen.findByLabelText('Nombre del equipo')).toHaveValue('Laptop Latitude')
    expect(screen.getByLabelText('Código patrimonial')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Código patrimonial')).toHaveValue('INV-0042')
    expect(screen.queryByText(TEXTOS_EQUIPO.etiquetaEstadoInicial)).toBeNull()
  })

  it('guarda nombre, categoría y marca (sin el código)', async () => {
    obtenerEquipo.mockResolvedValue(exito(equipo))
    actualizarEquipo.mockResolvedValue(exito(equipo))
    editar()
    await userEvent.selectOptions(await screen.findByLabelText('Categoría'), 'Monitores')
    await pulsar('Guardar cambios')

    await waitFor(() => expect(actualizarEquipo).toHaveBeenCalledTimes(1))
    expect(actualizarEquipo.mock.calls[0].slice(0, 2)).toEqual([
      ID,
      { nombre: 'Laptop Latitude', categoria: 'Monitores', marca: 'Dell' },
    ])
  })
})
