import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { cambiarEstadoEquipo, listarEquipos } from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import { conflicto, exito, pagina } from '../test/formularios.js'
import EquiposPage from './EquiposPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarEquipos: vi.fn(),
  cambiarEstadoEquipo: vi.fn(),
}))

const unEquipo = (id, codigo, estado) => ({
  id,
  codigoPatrimonial: codigo,
  nombre: `Equipo ${codigo}`,
  categoria: 'Laptops',
  marca: 'Dell',
  estado,
})
const DISPONIBLE = unEquipo('d1', 'INV-0001', 'Disponible')
const PRESTADO = unEquipo('p2', 'INV-0002', 'Prestado')
const MANTENIMIENTO = unEquipo('m5', 'INV-0005', 'Mantenimiento')
const BAJA = unEquipo('b6', 'INV-0006', 'Baja')

const montar = (sesion = SESIONES.responsable) =>
  renderEnRuta(<EquiposPage />, { ruta: '/equipos', sesionInicial: sesion })
const abrirCambio = async (codigo) =>
  userEvent.click(await screen.findByRole('button', { name: `Cambiar estado de ${codigo}` }))
const modal = () => screen.getByRole('dialog')

beforeEach(() => {
  vi.resetAllMocks()
  listarEquipos.mockResolvedValue(exito(pagina([DISPONIBLE, PRESTADO, MANTENIMIENTO, BAJA])))
})

describe('Equipos: inventario', () => {
  it('el Colaborador consulta pero no ve acciones de gestión', async () => {
    montar(SESIONES.colaborador)
    await screen.findByText('Equipo INV-0001')

    expect(screen.queryByRole('columnheader', { name: 'Acciones' })).toBeNull()
    expect(screen.queryByRole('link', { name: TEXTOS_EQUIPO.nuevo })).toBeNull()
    expect(screen.queryByRole('button', { name: /Cambiar estado/ })).toBeNull()
  })

  it('el Responsable y el Administrador ven «Nuevo equipo», «Editar» y «Cambiar estado»', async () => {
    montar(SESIONES.administrador)
    await screen.findByText('Equipo INV-0001')

    expect(screen.getByRole('link', { name: TEXTOS_EQUIPO.nuevo })).toHaveAttribute(
      'href',
      '/equipos/nuevo',
    )
    expect(screen.getByRole('link', { name: 'Editar INV-0001' })).toHaveAttribute(
      'href',
      '/equipos/d1/editar',
    )
  })

  it('busca y filtra en el servidor (texto, estado y categoría)', async () => {
    montar()
    await screen.findByText('Equipo INV-0001')
    await userEvent.type(screen.getByLabelText('Buscar equipos'), 'dell')
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Prestado')
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Laptops')

    await waitFor(() =>
      expect(listarEquipos).toHaveBeenLastCalledWith(
        expect.objectContaining({
          texto: 'dell',
          estado: 'Prestado',
          categoria: 'Laptops',
          pagina: 1,
        }),
      ),
    )
  })

  it('sin resultados con filtros ofrece limpiarlos', async () => {
    listarEquipos.mockResolvedValue(exito(pagina([])))
    montar()
    await userEvent.type(await screen.findByLabelText('Buscar equipos'), 'zzz')

    expect(await screen.findByText(TEXTOS_EQUIPO.sinCoincidencias)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(screen.getByLabelText('Buscar equipos')).toHaveValue('')
  })
})

describe('Equipos: cambiar estado con confirmación', () => {
  it('desde Disponible ofrece solo Mantenimiento y Baja', async () => {
    montar()
    await abrirCambio('INV-0001')

    const opciones = [...within(modal()).getByLabelText('Nuevo estado').querySelectorAll('option')]
    expect(opciones.map((o) => o.textContent)).toEqual(['Selecciona…', 'Mantenimiento', 'Baja'])
    expect(within(modal()).getByRole('button', { name: 'Cambiar estado' })).toBeDisabled()
  })

  it('desde Mantenimiento ofrece Disponible y Baja', async () => {
    montar()
    await abrirCambio('INV-0005')

    const opciones = [...within(modal()).getByLabelText('Nuevo estado').querySelectorAll('option')]
    expect(opciones.map((o) => o.textContent)).toEqual(['Selecciona…', 'Disponible', 'Baja'])
  })

  it.each([
    ['INV-0002', 'Prestado'],
    ['INV-0006', 'Baja'],
  ])(
    '%s (%s) no se puede cambiar: el modal explica por qué y no deja confirmar',
    async (codigo, estado) => {
      montar()
      await abrirCambio(codigo)

      expect(within(modal()).getByText(TEXTOS_EQUIPO.sinTransiciones[estado])).toBeInTheDocument()
      expect(within(modal()).queryByLabelText('Nuevo estado')).toBeNull()
      expect(within(modal()).getByRole('button', { name: 'Cambiar estado' })).toBeDisabled()
    },
  )

  it('elegir un estado muestra qué va a pasar; Baja además advierte que es definitivo', async () => {
    montar()
    await abrirCambio('INV-0001')
    await userEvent.selectOptions(within(modal()).getByLabelText('Nuevo estado'), 'Mantenimiento')
    expect(
      within(modal()).getByText('INV-0001 pasará de Disponible a Mantenimiento.'),
    ).toBeInTheDocument()
    expect(within(modal()).queryByText(TEXTOS_EQUIPO.advertenciaBaja)).toBeNull()

    await userEvent.selectOptions(within(modal()).getByLabelText('Nuevo estado'), 'Baja')
    expect(within(modal()).getByText(TEXTOS_EQUIPO.advertenciaBaja)).toBeInTheDocument()
  })

  it('confirmar cambia el estado, avisa y recarga el inventario', async () => {
    cambiarEstadoEquipo.mockResolvedValue(exito({}))
    montar()
    await abrirCambio('INV-0001')
    await userEvent.selectOptions(within(modal()).getByLabelText('Nuevo estado'), 'Mantenimiento')
    const antes = listarEquipos.mock.calls.length
    await userEvent.click(within(modal()).getByRole('button', { name: 'Cambiar estado' }))

    await waitFor(() => expect(cambiarEstadoEquipo).toHaveBeenCalledWith('d1', 'Mantenimiento'))
    expect(await screen.findByText(TEXTOS_EQUIPO.estadoCambiado)).toBeInTheDocument()
    await waitFor(() => expect(listarEquipos.mock.calls.length).toBeGreaterThan(antes))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('EQ-01: con un préstamo activo, el modal sigue abierto con el mensaje y qué hacer', async () => {
    cambiarEstadoEquipo.mockResolvedValue(conflicto(MENSAJES.equipoConPrestamoActivo, 'EQ-01'))
    montar()
    await abrirCambio('INV-0001')
    await userEvent.selectOptions(within(modal()).getByLabelText('Nuevo estado'), 'Baja')
    await userEvent.click(within(modal()).getByRole('button', { name: 'Cambiar estado' }))

    const alerta = await within(modal()).findByRole('alert')
    expect(alerta).toHaveTextContent(MENSAJES.equipoConPrestamoActivo)
    expect(alerta).toHaveTextContent('Registra primero la devolución del préstamo activo.')
  })

  it('Escape cierra el modal sin cambiar nada', async () => {
    montar()
    await abrirCambio('INV-0001')
    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(cambiarEstadoEquipo).not.toHaveBeenCalled()
  })
})
