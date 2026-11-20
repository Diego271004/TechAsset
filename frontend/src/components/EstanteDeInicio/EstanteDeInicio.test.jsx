import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RESULTADO } from '../../services/llamarApi.js'
import { listarEquipos, listarPrestamos } from '../../services/recursosService.js'
import EstanteDeInicio, { situacionDelEquipo } from './EstanteDeInicio.jsx'

vi.mock('../../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarEquipos: vi.fn(),
  listarPrestamos: vi.fn(),
}))

const equipo = (id, codigoPatrimonial, estado) => ({
  id,
  codigoPatrimonial,
  nombre: `Equipo ${codigoPatrimonial}`,
  categoria: 'Laptop',
  estado,
})
const exito = (elementos) => ({ tipo: RESULTADO.exito, data: { elementos } })

function dibujar() {
  return render(
    <MemoryRouter>
      <EstanteDeInicio />
    </MemoryRouter>,
  )
}

describe('situacionDelEquipo', () => {
  it('un equipo prestado cuyo código tiene un préstamo vencido es «vencido»', () => {
    const vencidos = new Set(['PAT-2'])
    expect(situacionDelEquipo(equipo('1', 'PAT-2', 'Prestado'), vencidos)).toBe('vencido')
    expect(situacionDelEquipo(equipo('2', 'PAT-3', 'Prestado'), vencidos)).toBe('prestado')
    expect(situacionDelEquipo(equipo('3', 'PAT-4', 'Disponible'), vencidos)).toBe('disponible')
    expect(situacionDelEquipo(equipo('4', 'PAT-5', 'Mantenimiento'), vencidos)).toBe(
      'mantenimiento',
    )
  })

  it('un estado desconocido se muestra como baja y no rompe el estante', () => {
    expect(situacionDelEquipo(equipo('1', 'PAT-1', 'Otro'), new Set())).toBe('baja')
  })
})

describe('EstanteDeInicio', () => {
  beforeEach(() => vi.clearAllMocks())

  it('dibuja un enlace por equipo y lista los préstamos vencidos con quién los tiene', async () => {
    listarEquipos.mockResolvedValue(
      exito([equipo('1', 'PAT-1', 'Disponible'), equipo('2', 'PAT-2', 'Prestado')]),
    )
    listarPrestamos.mockResolvedValue(
      exito([
        {
          id: 'p1',
          codigoPatrimonial: 'PAT-2',
          equipoNombre: 'Equipo PAT-2',
          usuarioNombre: 'Ana Quispe',
          fechaDevolucion: '2026-11-01',
          vencido: true,
        },
        { id: 'p2', codigoPatrimonial: 'PAT-9', vencido: false },
      ]),
    )
    dibujar()

    const estante = await screen.findByRole('region', { name: 'Estado del inventario' })
    const enlaces = within(estante).getAllByRole('link')
    expect(enlaces).toHaveLength(2)
    expect(enlaces[1]).toHaveAttribute('href', '/equipos?texto=PAT-2')
    expect(enlaces[1]).toHaveAttribute('data-situacion', 'vencido')

    const atencion = screen.getByRole('region', { name: 'Para revisar hoy' })
    expect(atencion).toHaveTextContent('1 préstamo vencido')
    expect(atencion).toHaveTextContent('Lo tiene Ana Quispe')
  })

  it('sin vencidos lo dice con calma en lugar de dejar el bloque vacío', async () => {
    listarEquipos.mockResolvedValue(exito([equipo('1', 'PAT-1', 'Disponible')]))
    listarPrestamos.mockResolvedValue(exito([]))
    dibujar()
    expect(await screen.findByText('Ningún préstamo está vencido.')).toBeInTheDocument()
  })

  it('si la carga falla muestra un aviso y no rompe Inicio', async () => {
    listarEquipos.mockResolvedValue({ tipo: RESULTADO.error })
    listarPrestamos.mockResolvedValue(exito([]))
    dibujar()
    expect(
      await screen.findByText('No se pudo cargar el estado del inventario.'),
    ).toBeInTheDocument()
  })
})
