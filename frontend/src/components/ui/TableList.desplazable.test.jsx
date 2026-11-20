import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import TableList from './TableList.jsx'

const columnas = [
  { clave: 'codigo', titulo: 'Código' },
  { clave: 'nombre', titulo: 'Nombre' },
]
const filas = [{ id: 1, codigo: 'INV-0001', nombre: 'Laptop Latitude 5440' }]

let observadores = []
let medidas

class ObservadorFalso {
  constructor(devolucion) {
    this.devolucion = devolucion
    observadores.push(this)
  }

  observe() {}

  disconnect() {
    observadores = observadores.filter((o) => o !== this)
  }
}

beforeEach(() => {
  observadores = []
  medidas = { scrollWidth: 300, clientWidth: 300 } // cabe: no se desplaza
  vi.stubGlobal('ResizeObserver', ObservadorFalso)
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(
    () => medidas.scrollWidth,
  )
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(
    () => medidas.clientWidth,
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const dibujar = () =>
  render(<TableList titulo="Equipos disponibles" columnas={columnas} filas={filas} />)

describe('TableList: una tabla que se puede desplazar es una región que el teclado alcanza (WCAG 2.1.1)', () => {
  it('si la tabla cabe, no añade una parada de Tab', () => {
    dibujar()

    expect(screen.queryByRole('region', { name: 'Equipos disponibles' })).not.toBeInTheDocument()
  })

  it('si la tabla es más ancha que su contenedor (letra muy grande), el contenedor es una región con nombre y tabindex 0', () => {
    medidas = { scrollWidth: 900, clientWidth: 600 }

    dibujar()

    const region = screen.getByRole('region', { name: 'Equipos disponibles' })
    expect(region).toHaveAttribute('tabindex', '0')
  })

  it('si el ancho cambia después (se agranda la letra o se cambia el tamaño de la ventana), la región aparece y desaparece', () => {
    dibujar()
    expect(screen.queryByRole('region', { name: 'Equipos disponibles' })).not.toBeInTheDocument()

    medidas = { scrollWidth: 900, clientWidth: 600 }
    act(() => observadores.forEach((o) => o.devolucion()))
    expect(screen.getByRole('region', { name: 'Equipos disponibles' })).toHaveAttribute(
      'tabindex',
      '0',
    )

    medidas = { scrollWidth: 500, clientWidth: 600 }
    act(() => observadores.forEach((o) => o.devolucion()))
    expect(screen.queryByRole('region', { name: 'Equipos disponibles' })).not.toBeInTheDocument()
  })

  it('al desmontar deja de observar', () => {
    const { unmount } = dibujar()
    expect(observadores.length).toBeGreaterThan(0)

    unmount()

    expect(observadores).toHaveLength(0)
  })

  it('sin ResizeObserver (navegadores muy antiguos) no se rompe', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    medidas = { scrollWidth: 900, clientWidth: 600 }

    expect(() => dibujar()).not.toThrow()
    expect(screen.getByRole('region', { name: 'Equipos disponibles' })).toBeInTheDocument()
  })
})
