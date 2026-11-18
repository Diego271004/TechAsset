import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { MOTIVO_NO_PRESTABLE, TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import {
  buscarColaboradores,
  listarEquipos,
  registrarPrestamoDirecto,
  solicitarPrestamo,
} from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import {
  conflicto,
  errorDe,
  exito,
  fechaEn,
  isoDe,
  pagina,
  peticionPendiente,
  pulsar,
} from '../test/formularios.js'
import PrestamoFormPage from './PrestamoFormPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarEquipos: vi.fn(),
  buscarColaboradores: vi.fn(),
  solicitarPrestamo: vi.fn(),
  registrarPrestamoDirecto: vi.fn(),
}))

const unEquipo = (id, codigo, estado, nombre = 'Laptop Latitude') => ({
  id,
  codigoPatrimonial: codigo,
  nombre,
  categoria: 'Laptops',
  marca: 'Dell',
  estado,
})
const E1 = 'e1111111-1111-4111-8111-111111111111'
const COLABORADOR = 'c2222222-2222-4222-8222-222222222222'
const EQUIPOS = [
  unEquipo('e2222222-2222-4222-8222-222222222222', 'INV-0002', 'Prestado'),
  unEquipo('e5555555-5555-4555-8555-555555555555', 'INV-0005', 'Mantenimiento'),
  unEquipo(E1, 'INV-0001', 'Disponible'),
  unEquipo('e6666666-6666-4666-8666-666666666666', 'INV-0006', 'Baja'),
]

const colaborador = () =>
  renderEnRuta(<PrestamoFormPage />, {
    ruta: '/prestamos/nuevo',
    sesionInicial: SESIONES.colaborador,
  })
const responsable = () =>
  renderEnRuta(<PrestamoFormPage />, {
    ruta: '/prestamos/nuevo',
    sesionInicial: SESIONES.responsable,
  })

const elegirEquipo = async (codigo = 'INV-0001') =>
  userEvent.click(await screen.findByRole('radio', { name: new RegExp(codigo) }))
const escribirFecha = async (etiqueta, texto) => {
  const campo = screen.getByLabelText(etiqueta)
  await userEvent.clear(campo)
  await userEvent.type(campo, texto.replaceAll('/', ''))
}

beforeEach(() => {
  vi.resetAllMocks()
  listarEquipos.mockResolvedValue(exito(pagina(EQUIPOS)))
  buscarColaboradores.mockResolvedValue(
    exito([
      {
        id: COLABORADOR,
        nombreCompleto: 'Ana Torres Quiroz',
        correo: 'ana.torres@innovatech.com.pe',
        area: 'Finanzas',
      },
    ]),
  )
})

describe('Préstamo: el selector de equipo', () => {
  it('ofrece solo los Disponibles y explica por qué los demás no se pueden elegir', async () => {
    colaborador()
    await screen.findByRole('radio', { name: /INV-0001/ })

    expect(screen.getByRole('radio', { name: /INV-0001/ })).toBeEnabled()
    for (const [codigo, estado] of [
      ['INV-0002', 'Prestado'],
      ['INV-0005', 'Mantenimiento'],
      ['INV-0006', 'Baja'],
    ]) {
      const opcion = screen.getByRole('radio', { name: new RegExp(codigo) })
      expect(opcion, codigo).toBeDisabled()
      expect(opcion).toHaveAccessibleDescription(MOTIVO_NO_PRESTABLE[estado])
    }
  })

  it('los Disponibles aparecen primero', async () => {
    colaborador()
    const radios = await screen.findAllByRole('radio')
    expect(radios[0]).toHaveAccessibleName(/INV-0001/)
  })

  it('busca en el servidor con el texto escrito', async () => {
    colaborador()
    await screen.findByRole('radio', { name: /INV-0001/ })
    await userEvent.type(screen.getByLabelText('Buscar equipo'), 'dell')

    await waitFor(() =>
      expect(listarEquipos).toHaveBeenLastCalledWith({ texto: 'dell', tamano: 50 }),
    )
  })
})

describe('Préstamo: solicitar (Colaborador)', () => {
  it('no muestra el selector de colaborador y propone hoy como fecha del préstamo', async () => {
    colaborador()
    await screen.findByRole('radio', { name: /INV-0001/ })

    expect(screen.queryByLabelText('Colaborador')).toBeNull()
    expect(screen.getByLabelText('Fecha del préstamo')).toHaveValue(fechaEn(0))
    expect(
      screen.getByRole('heading', { name: TEXTOS_PRESTAMO.tituloSolicitar }),
    ).toBeInTheDocument()
  })

  it('vacío: avisa el equipo y la fecha de devolución, con el foco en el primero y sin llamar a la API', async () => {
    colaborador()
    await screen.findByRole('radio', { name: /INV-0001/ })
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    expect(screen.getByText(MENSAJES.equipoVacio)).toBeInTheDocument()
    expect(errorDe('Fecha de devolución')).toHaveTextContent(MENSAJES.fechaDevolucionVacia)
    expect(errorDe('Fecha de devolución').querySelector('svg')).not.toBeNull()
    expect(screen.getByLabelText('Buscar equipo')).toHaveFocus()
    expect(solicitarPrestamo).not.toHaveBeenCalled()
  })

  it('RN-04: la devolución el mismo día del préstamo muestra el mensaje del backend', async () => {
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(0))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    expect(errorDe('Fecha de devolución')).toHaveTextContent(MENSAJES.fechaDevolucionNoPosterior)
    expect(screen.getByLabelText('Fecha de devolución')).toHaveFocus()
    expect(solicitarPrestamo).not.toHaveBeenCalled()
  })

  it('RN-04: la devolución un día antes también; un día después es la frontera válida', async () => {
    solicitarPrestamo.mockResolvedValue(exito({ id: 'p1' }))
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(-1))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)
    expect(errorDe('Fecha de devolución')).toHaveTextContent(MENSAJES.fechaDevolucionNoPosterior)

    await escribirFecha('Fecha de devolución', fechaEn(1))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)
    await waitFor(() => expect(solicitarPrestamo).toHaveBeenCalledTimes(1))
  })

  it('la fecha del préstamo anterior a hoy se rechaza con el mensaje del backend', async () => {
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha del préstamo', fechaEn(-1))
    await escribirFecha('Fecha de devolución', fechaEn(3))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    expect(errorDe('Fecha del préstamo')).toHaveTextContent(MENSAJES.fechaPrestamoPasada)
  })

  it('una fecha escrita de forma imposible pide el formato', async () => {
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', '31/02/2026')
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    expect(errorDe('Fecha de devolución')).toHaveTextContent(TEXTOS.fechaFormatoInvalido)
  })

  it('éxito: envía el equipo y las fechas en formato ISO y vuelve a la lista con el aviso', async () => {
    solicitarPrestamo.mockResolvedValue(exito({ id: 'p1' }))
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    await waitFor(() => expect(solicitarPrestamo).toHaveBeenCalledTimes(1))
    expect(solicitarPrestamo.mock.calls[0][0]).toEqual({
      equipoId: E1,
      fechaPrestamo: isoDe(fechaEn(0)),
      fechaDevolucion: isoDe(fechaEn(5)),
    })
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/prestamos'))
    expect(screen.getByTestId('ubicacion').dataset.state).toContain(
      TEXTOS_PRESTAMO.solicitudEnviada,
    )
  })

  it('409 (RN-01): el mensaje de la regla y qué hacer, sin perder lo escrito', async () => {
    solicitarPrestamo.mockResolvedValue(conflicto(MENSAJES.equipoYaPrestado, 'RN-01'))
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent(MENSAJES.equipoYaPrestado)
    expect(alerta).toHaveTextContent('Elige otro equipo o espera a que lo devuelvan.')
    expect(screen.getByLabelText('Fecha de devolución')).toHaveValue(fechaEn(5))
  })

  it('409 de concurrencia: el mensaje ya dice que hay que actualizar la pantalla', async () => {
    solicitarPrestamo.mockResolvedValue(conflicto(MENSAJES.equipoCambioConcurrente, 'CONCURRENCIA'))
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await pulsar(TEXTOS_PRESTAMO.textoSolicitar)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Actualiza la pantalla e inténtalo de nuevo.',
    )
  })

  it('procesando: un doble clic envía una sola vez', async () => {
    const resolver = peticionPendiente(solicitarPrestamo)
    colaborador()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await userEvent.dblClick(screen.getByRole('button', { name: TEXTOS_PRESTAMO.textoSolicitar }))

    expect(solicitarPrestamo).toHaveBeenCalledTimes(1)
    resolver(exito({ id: 'p1' }))
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/prestamos'))
  })

  it('solo con el teclado: se elige el equipo con Espacio y Enter envía', async () => {
    solicitarPrestamo.mockResolvedValue(exito({ id: 'p1' }))
    colaborador()
    const opcion = await screen.findByRole('radio', { name: /INV-0001/ })
    opcion.focus()
    await userEvent.keyboard(' ')
    expect(opcion).toBeChecked()
    screen.getByLabelText('Fecha de devolución').focus()
    await userEvent.keyboard(`${fechaEn(4).replaceAll('/', '')}{Enter}`)

    await waitFor(() => expect(solicitarPrestamo).toHaveBeenCalledTimes(1))
  })
})

describe('Préstamo: registrar directo (Responsable, S-31)', () => {
  it('pide al colaborador y explica que queda activo y aprobado por el Responsable', async () => {
    responsable()
    await screen.findByRole('radio', { name: /INV-0001/ })

    expect(screen.getByLabelText('Colaborador')).toBeInTheDocument()
    expect(screen.getByText(TEXTOS_PRESTAMO.ayudaRegistroDirecto)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: TEXTOS_PRESTAMO.tituloRegistrarDirecto }),
    ).toBeInTheDocument()
  })

  it('sin colaborador: el mensaje del backend y el foco en ese campo', async () => {
    responsable()
    await elegirEquipo()
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await pulsar(TEXTOS_PRESTAMO.textoRegistrarDirecto)

    expect(errorDe('Colaborador')).toHaveTextContent(MENSAJES.colaboradorVacio)
    expect(screen.getByLabelText('Colaborador')).toHaveFocus()
    expect(registrarPrestamoDirecto).not.toHaveBeenCalled()
  })

  it('éxito: envía el colaborador junto al equipo y las fechas y no usa la solicitud', async () => {
    registrarPrestamoDirecto.mockResolvedValue(exito({ id: 'p1' }))
    responsable()
    await elegirEquipo()
    await within(screen.getByLabelText('Colaborador')).findByRole('option', { name: /Ana Torres/ })
    await userEvent.selectOptions(screen.getByLabelText('Colaborador'), COLABORADOR)
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await pulsar(TEXTOS_PRESTAMO.textoRegistrarDirecto)

    await waitFor(() => expect(registrarPrestamoDirecto).toHaveBeenCalledTimes(1))
    expect(registrarPrestamoDirecto.mock.calls[0][0]).toEqual({
      usuarioId: COLABORADOR,
      equipoId: E1,
      fechaPrestamo: isoDe(fechaEn(0)),
      fechaDevolucion: isoDe(fechaEn(5)),
    })
    expect(solicitarPrestamo).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/prestamos'))
    expect(screen.getByTestId('ubicacion').dataset.state).toContain(
      TEXTOS_PRESTAMO.prestamoRegistrado,
    )
  })

  it('400 del servidor sobre el colaborador se muestra junto a su campo', async () => {
    registrarPrestamoDirecto.mockResolvedValue({
      tipo: 'datosInvalidos',
      errores: { usuarioId: MENSAJES.colaboradorNoEncontrado },
    })
    responsable()
    await elegirEquipo()
    await within(screen.getByLabelText('Colaborador')).findByRole('option', { name: /Ana Torres/ })
    await userEvent.selectOptions(screen.getByLabelText('Colaborador'), COLABORADOR)
    await escribirFecha('Fecha de devolución', fechaEn(5))
    await pulsar(TEXTOS_PRESTAMO.textoRegistrarDirecto)

    expect(await screen.findByText(MENSAJES.colaboradorNoEncontrado)).toBeInTheDocument()
    expect(screen.getByLabelText('Colaborador')).toHaveFocus()
  })
})
