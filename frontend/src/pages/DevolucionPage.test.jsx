import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { RESULTADO } from '../services/llamarApi.js'
import { devolverPrestamo, obtenerPrestamo } from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import {
  conflicto,
  errorDe,
  escribir,
  exito,
  fechaEn,
  invalido,
  isoDe,
  peticionPendiente,
  pulsar,
} from '../test/formularios.js'
import DevolucionPage from './DevolucionPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  obtenerPrestamo: vi.fn(),
  devolverPrestamo: vi.fn(),
}))

const ID = 'a1b2c3d4-0000-4000-8000-000000000001'
const prestamo = () => ({
  id: ID,
  equipoId: 'e1',
  codigoPatrimonial: 'INV-0002',
  equipoNombre: 'Laptop ThinkPad E14',
  usuarioId: 'u1',
  usuarioNombre: 'Luis Campos Paz',
  usuarioArea: 'Ventas',
  fechaPrestamo: isoDe(fechaEn(-5)),
  fechaDevolucion: isoDe(fechaEn(2)),
  fechaDevolucionReal: null,
  estado: 'Activo',
  observacion: null,
  aprobadoPorId: 'r1',
  aprobadoPorNombre: 'Mario Huamán Soto',
  vencido: false,
})

const montar = () =>
  renderEnRuta(<DevolucionPage />, {
    ruta: `/prestamos/${ID}/devolver`,
    rutaDelElemento: '/prestamos/:id/devolver',
    sesionInicial: SESIONES.responsable,
  })

beforeEach(() => {
  vi.resetAllMocks()
  obtenerPrestamo.mockResolvedValue(exito(prestamo()))
})

describe('Devolución', () => {
  it('muestra a qué préstamo corresponde y propone hoy como fecha real', async () => {
    montar()

    expect(await screen.findByText(/Laptop ThinkPad E14 · Luis Campos Paz/)).toBeInTheDocument()
    expect(screen.getByText('INV-0002')).toBeInTheDocument()
    expect(screen.getByLabelText('Fecha de devolución')).toHaveValue(fechaEn(0))
    expect(screen.getByLabelText('Observaciones')).toHaveAccessibleDescription(
      TEXTOS_PRESTAMO.ayudaObservaciones,
    )
  })

  it('RN-10: sin observaciones no se envía y el error queda junto al campo con el foco', async () => {
    montar()
    await screen.findByLabelText('Observaciones')
    await escribir('Observaciones', '   ')
    await pulsar(TEXTOS_PRESTAMO.guardarDevolucion)

    expect(errorDe('Observaciones')).toHaveTextContent(MENSAJES.observacionesVacias)
    expect(errorDe('Observaciones').querySelector('svg')).not.toBeNull()
    expect(screen.getByLabelText('Observaciones')).toHaveFocus()
    expect(devolverPrestamo).not.toHaveBeenCalled()
  })

  it('la fecha real posterior a hoy y la anterior al préstamo se rechazan con los mensajes del backend', async () => {
    montar()
    await screen.findByLabelText('Observaciones')
    await escribir('Observaciones', 'Sin novedades.')
    const fecha = screen.getByLabelText('Fecha de devolución')

    await userEvent.clear(fecha)
    await userEvent.type(fecha, fechaEn(1).replaceAll('/', ''))
    await pulsar(TEXTOS_PRESTAMO.guardarDevolucion)
    expect(errorDe('Fecha de devolución')).toHaveTextContent(MENSAJES.fechaDevolucionRealFutura)

    await userEvent.clear(fecha)
    await userEvent.type(fecha, fechaEn(-6).replaceAll('/', ''))
    await pulsar(TEXTOS_PRESTAMO.guardarDevolucion)
    expect(errorDe('Fecha de devolución')).toHaveTextContent(MENSAJES.fechaDevolucionRealAnterior)
    expect(devolverPrestamo).not.toHaveBeenCalled()
  })

  it('éxito: envía la fecha ISO y las observaciones recortadas, y vuelve a la lista con el aviso', async () => {
    devolverPrestamo.mockResolvedValue(exito({ ...prestamo(), estado: 'Devuelto' }))
    montar()
    await screen.findByLabelText('Observaciones')
    await escribir('Observaciones', '  Devuelto con cargador.  ')
    await pulsar(TEXTOS_PRESTAMO.guardarDevolucion)

    await waitFor(() => expect(devolverPrestamo).toHaveBeenCalledTimes(1))
    expect(devolverPrestamo.mock.calls[0].slice(0, 2)).toEqual([
      ID,
      { fechaDevolucionReal: isoDe(fechaEn(0)), observaciones: 'Devuelto con cargador.' },
    ])
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/prestamos'))
    expect(screen.getByTestId('ubicacion').dataset.state).toContain(
      TEXTOS_PRESTAMO.devolucionRegistrada,
    )
  })

  it('409: si el préstamo ya no está activo, el mensaje y qué hacer, sin perder las observaciones', async () => {
    devolverPrestamo.mockResolvedValue(
      conflicto(MENSAJES.prestamoSoloActivoSeDevuelve, 'PR-ESTADO'),
    )
    montar()
    await screen.findByLabelText('Observaciones')
    await escribir('Observaciones', 'Sin novedades.')
    await pulsar(TEXTOS_PRESTAMO.guardarDevolucion)

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent(MENSAJES.prestamoSoloActivoSeDevuelve)
    expect(alerta).toHaveTextContent('Actualiza la lista para ver su estado actual.')
    expect(screen.getByLabelText('Observaciones')).toHaveValue('Sin novedades.')
  })

  it('400 del servidor sobre las observaciones se muestra junto al campo', async () => {
    devolverPrestamo.mockResolvedValue(invalido({ observaciones: MENSAJES.observacionesVacias }))
    montar()
    await screen.findByLabelText('Observaciones')
    await escribir('Observaciones', 'x')
    await pulsar(TEXTOS_PRESTAMO.guardarDevolucion)

    expect(await screen.findByText(MENSAJES.observacionesVacias)).toBeInTheDocument()
    expect(screen.getByLabelText('Observaciones')).toHaveFocus()
  })

  it('procesando: un doble clic registra una sola devolución', async () => {
    const resolver = peticionPendiente(devolverPrestamo)
    montar()
    await screen.findByLabelText('Observaciones')
    await escribir('Observaciones', 'Sin novedades.')
    await userEvent.dblClick(
      screen.getByRole('button', { name: TEXTOS_PRESTAMO.guardarDevolucion }),
    )

    expect(devolverPrestamo).toHaveBeenCalledTimes(1)
    resolver(exito(prestamo()))
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/prestamos'))
  })

  it('solo con el teclado: se escriben las observaciones y Ctrl+Enter no es necesario: Tab al botón y Espacio', async () => {
    devolverPrestamo.mockResolvedValue(exito(prestamo()))
    montar()
    await userEvent.click(await screen.findByLabelText('Observaciones'))
    await userEvent.keyboard('Sin novedades.{Tab}')
    // El foco pasa a «Volver» y luego al botón principal.
    await userEvent.tab()
    expect(screen.getByRole('button', { name: TEXTOS_PRESTAMO.guardarDevolucion })).toHaveFocus()
    await userEvent.keyboard(' ')

    await waitFor(() => expect(devolverPrestamo).toHaveBeenCalledTimes(1))
  })

  it('si el préstamo no carga, muestra el error y «Reintentar»', async () => {
    obtenerPrestamo.mockResolvedValueOnce({ tipo: RESULTADO.errorServidor })
    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJES.errorServidor)
    await pulsar('Reintentar')
    expect(await screen.findByLabelText('Observaciones')).toBeInTheDocument()
  })
})
