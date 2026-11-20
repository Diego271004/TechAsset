import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TEXTOS } from '../constants/messages.js'
import { TEXTOS_DASHBOARD, TEXTOS_REPORTE } from '../constants/textosSalida.js'
import {
  equiposMasUtilizados,
  equiposPorEstado,
  listarEquipos,
  listarMovimientos,
  listarPrestamos,
  obtenerDashboard,
  prestamosPorArea,
} from '../services/recursosService.js'
import * as csv from '../utils/csv.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import { exito, pagina } from '../test/formularios.js'
import DashboardPage from './DashboardPage.jsx'
import ReportesPage from './ReportesPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  obtenerDashboard: vi.fn(),
  equiposPorEstado: vi.fn(),
  equiposMasUtilizados: vi.fn(),
  prestamosPorArea: vi.fn(),
  listarEquipos: vi.fn(),
  listarMovimientos: vi.fn(),
  listarPrestamos: vi.fn(),
}))

const INDICADORES = {
  totalEquipos: 30,
  equiposDisponibles: 14,
  equiposPrestados: 10,
  equiposEnMantenimiento: 4,
  totalPrestamos: 41,
  areaMayorUso: 'Finanzas',
  prestamosAreaMayorUso: 12,
}
const ESTADOS = [
  { estado: 'Disponible', total: 14 },
  { estado: 'Prestado', total: 10 },
  { estado: 'Mantenimiento', total: 4 },
  { estado: 'Baja', total: 2 },
]
const UTILIZADOS = [
  {
    equipoId: 'e1',
    codigoPatrimonial: 'INV-0001',
    nombre: 'Laptop Latitude',
    categoria: 'Laptops',
    totalPrestamos: 7,
  },
  {
    equipoId: 'e2',
    codigoPatrimonial: 'INV-0004',
    nombre: 'MacBook Air',
    categoria: 'Laptops',
    totalPrestamos: 3,
  },
]
const AREAS = [
  { area: 'Finanzas', totalPrestamos: 12 },
  { area: 'Ventas', totalPrestamos: 6 },
]

beforeEach(() => {
  vi.resetAllMocks()
  obtenerDashboard.mockResolvedValue(exito(INDICADORES))
  equiposPorEstado.mockResolvedValue(exito(ESTADOS))
  equiposMasUtilizados.mockResolvedValue(exito(UTILIZADOS))
  prestamosPorArea.mockResolvedValue(exito(AREAS))
})

const montarInicio = (sesion = SESIONES.responsable) =>
  renderEnRuta(<DashboardPage ahora={new Date('2026-11-18T15:00:00Z')} />, {
    ruta: '/dashboard',
    sesionInicial: sesion,
  })

describe('Dashboard (RF-13)', () => {
  it('muestra los seis indicadores del caso, cada uno con su número y su etiqueta en texto', async () => {
    montarInicio()
    const grupo = await screen.findByRole('region', { name: TEXTOS_DASHBOARD.etiquetaIndicadores })
    const tarjetas = within(grupo)

    for (const [etiqueta, valor] of [
      [TEXTOS_DASHBOARD.totalEquipos, '30'],
      [TEXTOS_DASHBOARD.disponibles, '14'],
      [TEXTOS_DASHBOARD.prestados, '10'],
      [TEXTOS_DASHBOARD.mantenimiento, '4'],
      [TEXTOS_DASHBOARD.totalPrestamos, '41'],
      [TEXTOS_DASHBOARD.areaMayorUso, 'Finanzas'],
    ]) {
      const tarjeta = tarjetas.getByText(etiqueta).closest('article')
      expect(within(tarjeta).getByText(valor), etiqueta).toBeInTheDocument()
    }
    expect(tarjetas.getByText('12 préstamos')).toBeInTheDocument()
  })

  it('los indicadores de equipos llevan a la lista ya filtrada (la URL conserva el filtro)', async () => {
    montarInicio()
    const enlace = await screen.findByRole('link', { name: /14.*Equipos disponibles/ })
    expect(enlace).toHaveAttribute('href', '/equipos?estado=Disponible')
  })

  it('«Total de préstamos» aclara que cuenta solo activos y devueltos (S-20)', async () => {
    montarInicio()
    expect(await screen.findByText(TEXTOS_DASHBOARD.detalleTotalPrestamos)).toBeInTheDocument()
    expect(screen.getAllByText(TEXTOS_DASHBOARD.notaS20)).toHaveLength(2)
  })

  it('cada gráfico muestra el nombre y el número de cada barra y se puede ver como tabla con los mismos datos', async () => {
    montarInicio()
    const grafico = await screen.findByRole('region', { name: TEXTOS_DASHBOARD.tituloPorArea })
    expect(within(grafico).getByText('Finanzas')).toBeInTheDocument()
    expect(within(grafico).getByText('12')).toBeInTheDocument()

    await userEvent.click(
      within(grafico).getByRole('button', { name: TEXTOS_DASHBOARD.verComoTabla }),
    )
    const tabla = within(grafico).getByRole('table')
    expect(
      within(tabla).getByRole('columnheader', { name: TEXTOS_DASHBOARD.columnaPrestamos }),
    ).toBeInTheDocument()
    expect(within(tabla).getByText('Ventas')).toBeInTheDocument()
    expect(within(tabla).getByText('6')).toBeInTheDocument()

    await userEvent.click(
      within(grafico).getByRole('button', { name: TEXTOS_DASHBOARD.verComoGrafico }),
    )
    expect(within(grafico).queryByRole('table')).toBeNull()
  })

  it('el gráfico de equipos por estado usa la insignia con icono y texto de cada estado, no solo color', async () => {
    montarInicio()
    const grafico = await screen.findByRole('region', { name: TEXTOS_DASHBOARD.tituloEstado })
    for (const { estado, total } of ESTADOS) {
      const fila = within(grafico).getByText(estado).closest('li')
      expect(within(fila).getByText(String(total))).toBeInTheDocument()
      expect(fila.querySelector('svg')).not.toBeNull()
    }
  })

  it('el gráfico de más utilizados sale de los datos del servidor, en el orden en que llegan', async () => {
    montarInicio()
    const grafico = await screen.findByRole('region', {
      name: TEXTOS_DASHBOARD.tituloMasUtilizados,
    })
    const filas = within(grafico).getAllByRole('listitem')
    expect(filas[0]).toHaveTextContent('INV-0001')
    expect(filas[0]).toHaveTextContent('7')
    expect(filas[1]).toHaveTextContent('INV-0004')
    expect(equiposMasUtilizados).toHaveBeenCalledWith(5)
  })

  it('sin préstamos todavía dice «Sin préstamos todavía» y un gráfico vacío lo explica', async () => {
    obtenerDashboard.mockResolvedValue(
      exito({ ...INDICADORES, areaMayorUso: null, prestamosAreaMayorUso: 0 }),
    )
    prestamosPorArea.mockResolvedValue(exito([]))
    montarInicio()

    expect(await screen.findByText(TEXTOS_DASHBOARD.sinArea)).toBeInTheDocument()
    const grafico = screen.getByRole('region', { name: TEXTOS_DASHBOARD.tituloPorArea })
    expect(within(grafico).getByText(TEXTOS_DASHBOARD.sinDatos)).toBeInTheDocument()
    expect(
      within(grafico).queryByRole('button', { name: TEXTOS_DASHBOARD.verComoTabla }),
    ).toBeNull()
  })

  it('si falla una consulta se dice con «Reintentar», que vuelve a pedir todo', async () => {
    equiposPorEstado.mockResolvedValueOnce({ tipo: 'errorServidor' })
    montarInicio()

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: TEXTOS.reintentar }))
    expect(await screen.findByText(TEXTOS_DASHBOARD.totalEquipos)).toBeInTheDocument()
  })

  it('el Colaborador ve sus préstamos activos y pendientes, sin pedir indicadores de gestión', async () => {
    listarPrestamos.mockImplementation(async ({ estado }) =>
      exito(pagina([], estado === 'Activo' ? 2 : 1)),
    )
    montarInicio(SESIONES.colaborador)

    expect(await screen.findByRole('link', { name: /2.*Mis préstamos activos/ })).toHaveAttribute(
      'href',
      '/prestamos?estado=Activo',
    )
    expect(screen.getByRole('link', { name: /1.*Mis solicitudes pendientes/ })).toBeInTheDocument()
    expect(obtenerDashboard).not.toHaveBeenCalled()
  })
})

describe('Reportes', () => {
  const equipo = (n, estado) => ({
    id: `e${n}`,
    codigoPatrimonial: `INV-000${n}`,
    nombre: n === 3 ? '=HYPERLINK("http://x")' : `Equipo ${n}`,
    categoria: 'Laptops',
    marca: 'Dell',
    estado,
  })
  const montar = (sesion = SESIONES.responsable) =>
    renderEnRuta(<ReportesPage />, { ruta: '/reportes', sesionInicial: sesion })

  beforeEach(() => {
    listarEquipos.mockImplementation(async ({ estado, pagina: numero }) =>
      exito({
        elementos: [equipo(numero === 1 ? 1 : 3, estado)],
        total: 2,
        pagina: numero,
        tamanoPagina: 100,
      }),
    )
    listarMovimientos.mockResolvedValue(exito(pagina([], 0)))
  })

  it('el Responsable ve tres reportes y el Administrador, también los movimientos históricos', async () => {
    const { unmount } = montar()
    expect(await screen.findAllByRole('tab')).toHaveLength(3)
    expect(screen.queryByRole('tab', { name: TEXTOS_REPORTE.movimientos })).toBeNull()
    unmount()

    montar(SESIONES.administrador)
    expect(await screen.findAllByRole('tab')).toHaveLength(4)
  })

  it('trae todas las páginas del servidor y muestra las filas con el total', async () => {
    montar()

    expect(await screen.findByText('2 filas')).toBeInTheDocument()
    expect(listarEquipos).toHaveBeenCalledWith(
      expect.objectContaining({ estado: 'Disponible', pagina: 1, tamano: 100 }),
    )
    expect(listarEquipos).toHaveBeenCalledWith(expect.objectContaining({ pagina: 2 }))
  })

  it('«Exportar CSV» descarga lo que se ve, con BOM, y neutraliza las fórmulas', async () => {
    const descargar = vi.spyOn(csv, 'descargarCsv').mockImplementation(() => {})
    montar()
    await screen.findByText('2 filas')

    await userEvent.click(screen.getByRole('button', { name: TEXTOS_REPORTE.exportar }))

    expect(descargar).toHaveBeenCalledOnce()
    const [nombre, texto] = descargar.mock.calls[0]
    expect(nombre).toBe('equipos-disponibles.csv')
    expect(texto.startsWith('﻿')).toBe(true)
    expect(texto).toContain('Código,Nombre,Categoría,Marca,Estado')
    expect(texto).toContain('INV-0001,Equipo 1,Laptops,Dell,Disponible')
    expect(texto).toContain('"\'=HYPERLINK(""http://x"")"')
    expect(await screen.findByText(TEXTOS_REPORTE.exportado(2))).toBeInTheDocument()
    descargar.mockRestore()
  })

  it('«Imprimir» abre la vista de impresión y el reporte dice cuándo y quién lo generó', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {})
    montar()
    await screen.findByText('2 filas')

    await userEvent.click(screen.getByRole('button', { name: TEXTOS_REPORTE.imprimir }))

    expect(imprimir).toHaveBeenCalledOnce()
    expect(screen.getByText(/Generado el \d{2}\/\d{2}\/\d{4} por /)).toBeInTheDocument()
    imprimir.mockRestore()
  })

  it('cambiar de pestaña pide el otro reporte; «Préstamos por área» sale del servidor ya agrupado', async () => {
    montar()
    await screen.findByText('2 filas')

    await userEvent.click(screen.getByRole('tab', { name: TEXTOS_REPORTE.porArea }))

    expect(await screen.findByText('Finanzas')).toBeInTheDocument()
    expect(screen.getByText('Ventas')).toBeInTheDocument()
  })

  it('con más filas que el límite avisa que el archivo se corta y no sigue pidiendo páginas', async () => {
    listarEquipos.mockImplementation(async ({ pagina: numero }) =>
      exito({
        elementos: Array.from({ length: 100 }, (_, i) =>
          equipo(i + (numero - 1) * 100, 'Disponible'),
        ),
        total: 99999,
        pagina: numero,
        tamanoPagina: 100,
      }),
    )
    montar()

    expect(
      await screen.findByText(TEXTOS_REPORTE.truncado(TEXTOS_REPORTE.limiteDeFilas)),
    ).toBeInTheDocument()
    await waitFor(() => expect(listarEquipos).toHaveBeenCalledTimes(50))
    // Dibuja 5000 filas en jsdom: según la carga de la máquina tarda de 3 a 10 s, así que el límite por defecto (5 s) la hacía intermitente.
  }, 30000)

  it('un reporte sin filas lo dice y no ofrece exportar un archivo vacío', async () => {
    listarEquipos.mockResolvedValue(
      exito({ elementos: [], total: 0, pagina: 1, tamanoPagina: 100 }),
    )
    montar()

    expect(await screen.findByText(TEXTOS_REPORTE.sinFilas)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: TEXTOS_REPORTE.exportar })).toBeDisabled()
  })
})
