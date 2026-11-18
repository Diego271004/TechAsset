import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { aprobarPrestamo, listarPrestamos, rechazarPrestamo } from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import { conflicto, exito, pagina, peticionPendiente } from '../test/formularios.js'
import PrestamosPage from './PrestamosPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarPrestamos: vi.fn(),
  aprobarPrestamo: vi.fn(),
  rechazarPrestamo: vi.fn(),
}))

const unPrestamo = (id, estado, extra = {}) => ({
  id,
  equipoId: `e-${id}`,
  codigoPatrimonial: 'INV-0001',
  equipoNombre: 'Laptop Latitude',
  usuarioId: 'u1',
  usuarioNombre: 'Luis Campos Paz',
  usuarioArea: 'Ventas',
  fechaPrestamo: '2026-11-17',
  fechaDevolucion: '2026-11-24',
  fechaDevolucionReal: null,
  estado,
  observacion: null,
  aprobadoPorId: null,
  aprobadoPorNombre: null,
  vencido: false,
  ...extra,
})

const montar = (sesion = SESIONES.responsable) =>
  renderEnRuta(<PrestamosPage />, { ruta: '/prestamos', sesionInicial: sesion })
const modal = () => screen.getByRole('dialog')

beforeEach(() => {
  vi.resetAllMocks()
  listarPrestamos.mockImplementation(async ({ estado }) =>
    exito(
      pagina(
        estado === 'Activo'
          ? [unPrestamo('p2', 'Activo', { vencido: true })]
          : [unPrestamo('p1', estado || 'Pendiente')],
      ),
    ),
  )
})

describe('Préstamos: Responsable', () => {
  it('abre en «Pendientes», con las pestañas Activos e Historial, y consulta al servidor por estado', async () => {
    montar()
    await screen.findByText('Luis Campos Paz')

    expect(screen.getByRole('tab', { name: TEXTOS_PRESTAMO.pestanaPendientes })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(listarPrestamos).toHaveBeenLastCalledWith(
      expect.objectContaining({ estado: 'Pendiente', pagina: 1 }),
    )
    await userEvent.click(screen.getByRole('tab', { name: TEXTOS_PRESTAMO.pestanaActivos }))
    await waitFor(() =>
      expect(listarPrestamos).toHaveBeenLastCalledWith(
        expect.objectContaining({ estado: 'Activo' }),
      ),
    )
  })

  it('un préstamo Activo vencido lo marca con texto y ofrece «Registrar devolución»', async () => {
    montar()
    await userEvent.click(await screen.findByRole('tab', { name: TEXTOS_PRESTAMO.pestanaActivos }))

    expect(await screen.findByText(TEXTOS_PRESTAMO.vencido)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrar devolución de INV-0001' })).toHaveAttribute(
      'href',
      '/prestamos/p2/devolver',
    )
  })

  it('«Registrar préstamo» lleva al formulario directo (S-31)', async () => {
    montar()
    expect(
      await screen.findByRole('link', { name: TEXTOS_PRESTAMO.registrarDirecto }),
    ).toHaveAttribute('href', '/prestamos/nuevo')
  })

  it('aprobar pide confirmación y dice qué pasa; confirmar aprueba, avisa y recarga', async () => {
    aprobarPrestamo.mockResolvedValue(exito({}))
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Aprobar INV-0001 de Luis Campos Paz' }),
    )

    expect(modal()).toHaveAccessibleName(
      TEXTOS_PRESTAMO.tituloAprobar('INV-0001', 'Luis Campos Paz'),
    )
    expect(within(modal()).getByText(TEXTOS_PRESTAMO.resumenAprobar[0])).toBeInTheDocument()
    expect(aprobarPrestamo).not.toHaveBeenCalled()

    const antes = listarPrestamos.mock.calls.length
    await userEvent.click(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarAprobar }),
    )
    await waitFor(() => expect(aprobarPrestamo).toHaveBeenCalledWith('p1'))
    expect(await screen.findByText(TEXTOS_PRESTAMO.prestamoAprobado)).toBeInTheDocument()
    await waitFor(() => expect(listarPrestamos.mock.calls.length).toBeGreaterThan(antes))
  })

  it('409 (RN-01) al aprobar: el modal sigue abierto con el mensaje y qué hacer', async () => {
    aprobarPrestamo.mockResolvedValue(conflicto(MENSAJES.equipoYaPrestado, 'RN-01'))
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Aprobar INV-0001 de Luis Campos Paz' }),
    )
    await userEvent.click(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarAprobar }),
    )

    const alerta = await within(modal()).findByRole('alert')
    expect(alerta).toHaveTextContent(MENSAJES.equipoYaPrestado)
    expect(alerta).toHaveTextContent('Elige otro equipo o espera a que lo devuelvan.')
  })

  it('409 de concurrencia al aprobar: dice que hay que actualizar la pantalla', async () => {
    aprobarPrestamo.mockResolvedValue(conflicto(MENSAJES.equipoCambioConcurrente, 'CONCURRENCIA'))
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Aprobar INV-0001 de Luis Campos Paz' }),
    )
    await userEvent.click(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarAprobar }),
    )

    expect(await within(modal()).findByRole('alert')).toHaveTextContent(
      'Actualiza la pantalla e inténtalo de nuevo.',
    )
  })

  it('procesando: un doble clic en «Aprobar préstamo» aprueba una sola vez', async () => {
    const resolver = peticionPendiente(aprobarPrestamo)
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Aprobar INV-0001 de Luis Campos Paz' }),
    )
    await userEvent.dblClick(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarAprobar }),
    )

    expect(aprobarPrestamo).toHaveBeenCalledTimes(1)
    resolver(exito({}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('rechazar permite un motivo opcional y lo envía recortado', async () => {
    rechazarPrestamo.mockResolvedValue(exito({}))
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Rechazar INV-0001 de Luis Campos Paz' }),
    )
    await userEvent.type(within(modal()).getByLabelText('Motivo (opcional)'), '  Sin sustento.  ')
    await userEvent.click(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarRechazar }),
    )

    await waitFor(() => expect(rechazarPrestamo).toHaveBeenCalledWith('p1', 'Sin sustento.'))
    expect(await screen.findByText(TEXTOS_PRESTAMO.prestamoRechazado)).toBeInTheDocument()
  })

  it('rechazar sin motivo es válido', async () => {
    rechazarPrestamo.mockResolvedValue(exito({}))
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Rechazar INV-0001 de Luis Campos Paz' }),
    )
    await userEvent.click(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarRechazar }),
    )

    await waitFor(() => expect(rechazarPrestamo).toHaveBeenCalledWith('p1', ''))
  })

  it('un motivo de más de 500 caracteres se rechaza junto al campo y no se envía', async () => {
    montar()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Rechazar INV-0001 de Luis Campos Paz' }),
    )
    await userEvent.click(within(modal()).getByLabelText('Motivo (opcional)'))
    await userEvent.paste('a'.repeat(501))
    await userEvent.click(
      within(modal()).getByRole('button', { name: TEXTOS_PRESTAMO.confirmarRechazar }),
    )

    expect(within(modal()).getByText(MENSAJES.motivoDemasiadoLargo)).toBeInTheDocument()
    expect(rechazarPrestamo).not.toHaveBeenCalled()
  })
})

describe('Préstamos: Colaborador y Administrador', () => {
  it('el Colaborador ve «Mis préstamos», sin pestañas, sin la columna de persona y con «Solicitar préstamo»', async () => {
    montar(SESIONES.colaborador)
    await screen.findByText('Laptop Latitude')

    expect(screen.getByRole('heading', { name: TEXTOS_PRESTAMO.tituloMios })).toBeInTheDocument()
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'Persona' })).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'Acciones' })).toBeNull()
    expect(screen.getByRole('link', { name: TEXTOS_PRESTAMO.solicitar })).toBeInTheDocument()
  })

  it('el Colaborador sin préstamos ve cómo pedir el primero', async () => {
    listarPrestamos.mockResolvedValue(exito(pagina([])))
    montar(SESIONES.colaborador)

    expect(await screen.findByText(TEXTOS_PRESTAMO.sinPrestamosColaborador)).toBeInTheDocument()
  })

  it('una pestaña sin préstamos dice que no hay resultados y «Limpiar filtros» vuelve a Pendientes', async () => {
    listarPrestamos.mockImplementation(async ({ estado }) =>
      exito(pagina(estado === 'Activo' ? [] : [unPrestamo('p1', 'Pendiente')])),
    )
    montar()
    await screen.findByText('Luis Campos Paz')

    await userEvent.click(screen.getByRole('tab', { name: TEXTOS_PRESTAMO.pestanaActivos }))
    expect(await screen.findByText(TEXTOS.sinResultadosConFiltros)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: TEXTOS.limpiarFiltros }))
    expect(await screen.findByText('Luis Campos Paz')).toBeInTheDocument()
  })

  it('el Administrador consulta pero no aprueba ni registra', async () => {
    montar(SESIONES.administrador)
    await screen.findByText('Luis Campos Paz')

    expect(screen.queryByRole('button', { name: /Aprobar/ })).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'Acciones' })).toBeNull()
    expect(screen.queryByRole('link', { name: TEXTOS_PRESTAMO.registrarDirecto })).toBeNull()
  })
})
