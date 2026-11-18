import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TEXTOS } from '../constants/messages.js'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { listarEquipos, listarMovimientos } from '../services/recursosService.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import { exito, pagina } from '../test/formularios.js'
import EquiposPage from './EquiposPage.jsx'
import MovimientosPage from './MovimientosPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarEquipos: vi.fn(),
  listarMovimientos: vi.fn(),
}))

const equipo = (n) => ({
  id: `e${n}`,
  codigoPatrimonial: `INV-000${n}`,
  nombre: `Equipo ${n}`,
  categoria: 'Laptops',
  marca: 'Dell',
  estado: 'Prestado',
})
const ubicacion = () => screen.getByTestId('ubicacion')
const montarEquipos = (ruta = '/equipos') =>
  renderEnRuta(<EquiposPage />, { ruta, sesionInicial: SESIONES.responsable })

beforeEach(() => {
  vi.resetAllMocks()
  listarEquipos.mockResolvedValue(exito(pagina([equipo(1), equipo(2)], 31)))
})

describe('Listados de salida: la vista vive en la URL', () => {
  it('abre con los filtros, el orden y la página que trae el enlace y los pide al servidor', async () => {
    montarEquipos('/equipos?estado=Prestado&marca=dell&orden=nombre&direccion=desc&pagina=2')
    await screen.findByText('Equipo 1')

    expect(listarEquipos).toHaveBeenLastCalledWith(
      expect.objectContaining({
        estado: 'Prestado',
        marca: 'dell',
        orden: 'nombre',
        direccion: 'desc',
        pagina: 2,
      }),
    )
  })

  it('muestra el total de resultados y los filtros activos como chips', async () => {
    montarEquipos('/equipos?estado=Prestado&marca=dell')
    await screen.findByText('Equipo 1')

    expect(screen.getByText('31 resultados')).toBeInTheDocument()
    const chips = within(screen.getByRole('list', { name: TEXTOS.filtrosActivos }))
    expect(chips.getByText('Prestado')).toBeInTheDocument()
    expect(chips.getByText('dell')).toBeInTheDocument()
  })

  it('quitar un chip pide la lista sin ese filtro y lo saca de la URL; «Quitar todos» deja la lista limpia', async () => {
    montarEquipos('/equipos?estado=Prestado&marca=dell')
    await screen.findByText('Equipo 1')

    await userEvent.click(screen.getByRole('button', { name: TEXTOS.quitarFiltro('Marca') }))
    await waitFor(() => expect(ubicacion()).not.toHaveTextContent('marca'))
    expect(ubicacion()).toHaveTextContent('estado=Prestado')
    expect(listarEquipos).toHaveBeenLastCalledWith(expect.not.objectContaining({ marca: 'dell' }))

    await userEvent.click(screen.getByRole('button', { name: TEXTOS.quitarTodosLosFiltros }))
    await waitFor(() => expect(ubicacion()).not.toHaveTextContent('estado'))
    expect(screen.queryByRole('list', { name: TEXTOS.filtrosActivos })).toBeNull()
  })

  it('cambiar un filtro vuelve a la página 1 y lo escribe en la URL', async () => {
    montarEquipos('/equipos?pagina=3')
    await screen.findByText('Equipo 1')

    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Baja')

    await waitFor(() => expect(ubicacion()).toHaveTextContent('estado=Baja'))
    expect(ubicacion()).not.toHaveTextContent('pagina')
  })

  it('el texto que llega tras su pausa y un filtro elegido en ese mismo lapso quedan los dos en la URL', async () => {
    montarEquipos()
    await screen.findByText('Equipo 1')

    await userEvent.type(screen.getByLabelText('Buscar equipos'), 'dell')
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Baja') // antes de que pase la pausa del texto

    await waitFor(() => expect(ubicacion()).toHaveTextContent('texto=dell'))
    expect(ubicacion()).toHaveTextContent('estado=Baja')
  })

  it('pulsar un encabezado ordena en el servidor: ascendente, descendente y sin orden', async () => {
    montarEquipos()
    await screen.findByText('Equipo 1')
    const encabezado = () => screen.getByRole('columnheader', { name: /^Equipo/ })
    const pulsar = () => userEvent.click(within(encabezado()).getByRole('button'))

    expect(encabezado()).toHaveAttribute('aria-sort', 'none')
    await pulsar()
    await waitFor(() => expect(encabezado()).toHaveAttribute('aria-sort', 'ascending'))
    expect(listarEquipos).toHaveBeenLastCalledWith(
      expect.objectContaining({ orden: 'nombre', direccion: 'asc' }),
    )
    await pulsar()
    await waitFor(() => expect(encabezado()).toHaveAttribute('aria-sort', 'descending'))
    expect(ubicacion()).toHaveTextContent('direccion=desc')
    await pulsar()
    await waitFor(() => expect(encabezado()).toHaveAttribute('aria-sort', 'none'))
    expect(ubicacion()).not.toHaveTextContent('orden')
  })

  it('en el móvil el orden se elige en «Ordenar por», con las mismas columnas', async () => {
    montarEquipos()
    await screen.findByText('Equipo 1')

    await userEvent.selectOptions(screen.getByLabelText(TEXTOS.ordenarPor), 'marca:desc')

    await waitFor(() =>
      expect(listarEquipos).toHaveBeenLastCalledWith(
        expect.objectContaining({ orden: 'marca', direccion: 'desc' }),
      ),
    )
  })

  it('«sin datos» y «sin resultados para esos filtros» son estados distintos, cada uno con su ilustración', async () => {
    listarEquipos.mockResolvedValue(exito(pagina([])))
    const { unmount } = montarEquipos()
    expect(await screen.findByText(/Aún no hay equipos/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: TEXTOS.limpiarFiltros })).toBeNull()
    const sinDatos = screen.getByTestId('estado-vacio').innerHTML
    unmount()

    montarEquipos('/equipos?estado=Baja')
    expect(await screen.findByText(TEXTOS_EQUIPO.sinCoincidencias)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: TEXTOS.limpiarFiltros })).toBeInTheDocument()
    expect(screen.getByTestId('estado-vacio').innerHTML).not.toBe(sinDatos)
  })

  it('un error del servidor se dice con «Reintentar», que vuelve a pedir la lista', async () => {
    listarEquipos.mockResolvedValueOnce({ tipo: 'errorServidor' })
    montarEquipos()

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: TEXTOS.reintentar }))
    expect(await screen.findByText('Equipo 1')).toBeInTheDocument()
  })
})

describe('Movimientos (RF-17)', () => {
  const movimiento = (n) => ({
    id: `m${n}`,
    fechaHora: '2026-11-18T19:35:00Z',
    actorId: 'a1',
    actorNombre: 'Carla Rojas Medina',
    entidad: 'Prestamo',
    entidadId: 'p1',
    accion: 'Aprobar',
    estadoAnterior: 'Pendiente',
    estadoNuevo: 'Activo',
    detalle: 'INV-0001',
  })
  const montar = (ruta = '/movimientos') =>
    renderEnRuta(<MovimientosPage />, { ruta, sesionInicial: SESIONES.administrador })

  it('muestra fecha y hora de Lima, quién, qué entidad, la acción y el cambio de estado', async () => {
    listarMovimientos.mockResolvedValue(exito(pagina([movimiento(1)], 1)))
    montar()

    const fila = (await screen.findByText('Aprobar')).closest('tr')
    expect(within(fila).getByText('18/11/2026 14:35')).toBeInTheDocument()
    expect(within(fila).getByText('Carla Rojas Medina')).toBeInTheDocument()
    expect(within(fila).getByText('Préstamo')).toBeInTheDocument()
    expect(within(fila).getByText('Pendiente → Activo')).toBeInTheDocument()
  })

  it('filtra por entidad y por rango de fechas en el servidor, con la fecha como ISO en la URL', async () => {
    listarMovimientos.mockResolvedValue(exito(pagina([movimiento(1)], 1)))
    montar()
    await screen.findByText('Aprobar')

    await userEvent.selectOptions(screen.getByLabelText('Entidad'), 'Equipo')
    await userEvent.type(screen.getByLabelText('Desde'), '01112026')

    await waitFor(() =>
      expect(listarMovimientos).toHaveBeenLastCalledWith(
        expect.objectContaining({ entidad: 'Equipo', desde: '2026-11-01' }),
      ),
    )
    expect(ubicacion()).toHaveTextContent('desde=2026-11-01')
    expect(screen.getByText('01/11/2026')).toBeInTheDocument()
  })

  it('una fecha que no existe se dice junto al campo y no llega a la URL', async () => {
    listarMovimientos.mockResolvedValue(exito(pagina([], 0)))
    montar()
    await screen.findByText(/Aún no hay movimientos/)

    await userEvent.type(screen.getByLabelText('Hasta'), '31022026')

    expect(await screen.findByText(TEXTOS.fechaFormatoInvalido)).toBeInTheDocument()
    expect(ubicacion()).not.toHaveTextContent('hasta')
  })
})

describe('Listados de salida: los chips no desaparecen mientras se recarga', () => {
  it('al cambiar un filtro, los chips y el total siguen en pantalla hasta que llega la lista nueva', async () => {
    montarEquipos('/equipos?estado=Prestado')
    await screen.findByText('Equipo 1')
    let responder
    listarEquipos.mockReturnValue(new Promise((resolver) => (responder = resolver)))

    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Laptops')

    await waitFor(() => expect(ubicacion()).toHaveTextContent('categoria=Laptops'))
    expect(screen.getByRole('button', { name: TEXTOS.quitarFiltro('Estado') })).toBeInTheDocument()
    expect(screen.getByText('31 resultados')).toBeInTheDocument()
    responder(exito(pagina([equipo(1)], 1)))
    expect(await screen.findByText('1 resultado')).toBeInTheDocument()
  })
})

describe('Listados de salida: escribir con pausas no pierde letras', () => {
  it('si el texto anterior llega a la URL justo cuando se escribe una letra más, el campo conserva lo escrito', async () => {
    montarEquipos()
    await screen.findByText('Equipo 1')
    const campo = screen.getByLabelText('Buscar equipos')

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      fireEvent.change(campo, { target: { value: 'INV-00' } })
      // En el mismo instante en que vence la pausa de «INV-00» (y pasa a la URL) se escribe una letra más.
      act(() => {
        vi.advanceTimersByTime(300)
        fireEvent.change(campo, { target: { value: 'INV-002' } })
      })
      expect(campo).toHaveValue('INV-002')
      act(() => {
        vi.advanceTimersByTime(300)
      })
      expect(campo).toHaveValue('INV-002')
      expect(ubicacion()).toHaveTextContent('texto=INV-002')
    } finally {
      vi.useRealTimers()
    }
  })

  it('un cambio de la URL desde fuera (por ejemplo el botón «Atrás») sí se copia al campo', async () => {
    montarEquipos('/equipos?texto=dell')
    await screen.findByText('Equipo 1')
    expect(screen.getByLabelText('Buscar equipos')).toHaveValue('dell')
  })
})
