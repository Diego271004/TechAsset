import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  actualizarEquipo,
  actualizarUsuario,
  aprobarPrestamo,
  buscarColaboradores,
  cambiarEstadoEquipo,
  cambiarEstadoUsuario,
  consulta,
  crearEquipo,
  devolverPrestamo,
  listarEquipos,
  listarPrestamos,
  obtenerEquipo,
  obtenerPrestamo,
  obtenerUsuario,
  rechazarPrestamo,
  registrarPrestamoDirecto,
  solicitarPrestamo,
} from './recursosService.js'

const respuesta = () => ({ ok: true, status: 200, text: () => Promise.resolve('{}') })
const usar = () => {
  const simulado = vi.fn().mockResolvedValue(respuesta())
  vi.stubGlobal('fetch', simulado)
  return simulado
}
afterEach(() => vi.unstubAllGlobals())

describe('consulta: parámetros de la dirección', () => {
  it('omite los vacíos y codifica el resto', () => {
    expect(consulta({ texto: '', estado: undefined, pagina: 2, otro: null })).toBe('?pagina=2')
    expect(consulta({ texto: 'laptop dell', habilitado: false })).toBe(
      '?texto=laptop+dell&habilitado=false',
    )
    expect(consulta()).toBe('')
  })
})

describe('recursosService: cada operación usa su ruta y su método', () => {
  const ID = 'abc'

  it.each([
    ['obtenerUsuario', () => obtenerUsuario(ID), '/api/usuarios/abc', 'GET', undefined],
    [
      'actualizarUsuario',
      () => actualizarUsuario(ID, { nombres: 'A' }),
      '/api/usuarios/abc',
      'PUT',
      { nombres: 'A' },
    ],
    [
      'cambiarEstadoUsuario',
      () => cambiarEstadoUsuario(ID, false),
      '/api/usuarios/abc/estado',
      'PATCH',
      { habilitado: false },
    ],
    [
      'listarEquipos con filtros',
      () => listarEquipos({ texto: 'dell', estado: 'Disponible', pagina: 2, tamano: 10 }),
      '/api/equipos?texto=dell&estado=Disponible&pagina=2&tamano=10',
      'GET',
      undefined,
    ],
    ['obtenerEquipo', () => obtenerEquipo(ID), '/api/equipos/abc', 'GET', undefined],
    ['crearEquipo', () => crearEquipo({ a: 1 }), '/api/equipos', 'POST', { a: 1 }],
    ['actualizarEquipo', () => actualizarEquipo(ID, { a: 1 }), '/api/equipos/abc', 'PUT', { a: 1 }],
    [
      'cambiarEstadoEquipo',
      () => cambiarEstadoEquipo(ID, 'Baja'),
      '/api/equipos/abc/estado',
      'PATCH',
      { estado: 'Baja' },
    ],
    [
      'listarPrestamos',
      () => listarPrestamos({ estado: 'Pendiente' }),
      '/api/prestamos?estado=Pendiente',
      'GET',
      undefined,
    ],
    ['obtenerPrestamo', () => obtenerPrestamo(ID), '/api/prestamos/abc', 'GET', undefined],
    ['solicitarPrestamo', () => solicitarPrestamo({ a: 1 }), '/api/prestamos', 'POST', { a: 1 }],
    [
      'registrarPrestamoDirecto',
      () => registrarPrestamoDirecto({ a: 1 }),
      '/api/prestamos/directo',
      'POST',
      { a: 1 },
    ],
    ['aprobarPrestamo', () => aprobarPrestamo(ID), '/api/prestamos/abc/aprobar', 'POST', undefined],
    [
      'rechazarPrestamo',
      () => rechazarPrestamo(ID, 'No hay stock'),
      '/api/prestamos/abc/rechazar',
      'POST',
      { motivo: 'No hay stock' },
    ],
    [
      'devolverPrestamo',
      () => devolverPrestamo(ID, { observaciones: 'ok' }),
      '/api/prestamos/abc/devolucion',
      'POST',
      { observaciones: 'ok' },
    ],
    [
      'buscarColaboradores',
      () => buscarColaboradores('torres'),
      '/api/colaboradores?texto=torres',
      'GET',
      undefined,
    ],
  ])('%s', async (_nombre, llamar, ruta, metodo, cuerpo) => {
    const simulado = usar()
    await llamar()

    expect(simulado.mock.calls[0][0]).toBe(ruta)
    expect(simulado.mock.calls[0][1].method).toBe(metodo)
    const enviado = simulado.mock.calls[0][1].body
    expect(enviado === undefined ? undefined : JSON.parse(enviado)).toEqual(cuerpo)
  })
})
