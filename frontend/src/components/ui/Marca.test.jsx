import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Marca, { ALTO_MINIMO_SIMBOLO_COMPLETO, ANCHO_MINIMO_HORIZONTAL } from './Marca.jsx'
import MarcaAnimada from './MarcaAnimada.jsx'
import { TEXTOS_MARCA } from '../../constants/marca.js'

describe('Componente Marca (estática)', () => {
  it('renderiza el símbolo grande con viewBox 0 0 256 256 cuando tamaño >= 40', () => {
    const { container } = render(<Marca tamano={ALTO_MINIMO_SIMBOLO_COMPLETO} conTitulo />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('viewBox', '0 0 256 256')
    expect(svg).toHaveAttribute('role', 'img')
    expect(svg).toHaveAttribute('aria-label', TEXTOS_MARCA.nombre)
    expect(container.querySelector('title')).toHaveTextContent(TEXTOS_MARCA.nombre)
    // Contiene los 3 píxeles
    expect(container.querySelectorAll('rect')).toHaveLength(3)
  })

  it('renderiza el símbolo pequeño sin píxeles y con viewBox 40 40 176 176 cuando tamaño < 40', () => {
    const { container } = render(<Marca tamano={28} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('viewBox', '40 40 176 176')
    expect(container.querySelectorAll('rect')).toHaveLength(0)
  })

  it('cuando es decorativa lleva aria-hidden="true" y no tiene title', () => {
    const { container } = render(<Marca decorativa />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('title')).toBeNull()
  })

  it('variante horizontal respeta el ancho mínimo de 120 px y carga la imagen', () => {
    const { container } = render(<Marca variante="horizontal" tamano={100} />)
    const img = container.querySelector('img')
    expect(img).toBeInTheDocument()
    expect(Number(img.getAttribute('width'))).toBeGreaterThanOrEqual(ANCHO_MINIMO_HORIZONTAL)
  })

  it('aplica la clase correspondiente según el fondo especificado', () => {
    const { container: claro } = render(<Marca fondo="claro" />)
    expect(claro.querySelector('svg').getAttribute('class')).toMatch(/claro/)

    const { container: oscuro } = render(<Marca fondo="oscuro" />)
    expect(oscuro.querySelector('svg').getAttribute('class')).toMatch(/oscuro/)
  })
})

describe('Componente MarcaAnimada', () => {
  it('renderiza la etiqueta animada y el botón visible de pausa con nombre accesible sin aria-pressed', () => {
    render(<MarcaAnimada />)
    const boton = screen.getByRole('button', { name: TEXTOS_MARCA.pausarAnimacion })
    expect(boton).toBeInTheDocument()
    expect(boton).not.toHaveAttribute('aria-pressed')

    // Al pulsar pausa, el estado y el nombre accesible cambian sin duplicar estados con aria-pressed
    fireEvent.click(boton)
    expect(boton).not.toHaveAttribute('aria-pressed')
    expect(screen.getByRole('button', { name: TEXTOS_MARCA.reanudarAnimacion })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: TEXTOS_MARCA.pausarAnimacion })).toBeNull()
    expect(screen.getByTestId('marca-animada-contenedor').className).toMatch(/pausado/)
  })

  it('soporta el modo escaneando mostrando anuncio accesible', () => {
    render(<MarcaAnimada escaneando />)
    expect(screen.getByText(TEXTOS_MARCA.escaneando)).toBeInTheDocument()
  })

  it('reacciona al correo válido disparando una onda sutil aria-hidden', () => {
    const { rerender } = render(<MarcaAnimada reaccion={false} />)
    expect(screen.queryByTestId('onda-reaccion')).toBeNull()

    rerender(<MarcaAnimada reaccion={true} />)
    const onda = screen.getByTestId('onda-reaccion')
    expect(onda).toBeInTheDocument()
    expect(onda).toHaveAttribute('aria-hidden', 'true')
  })
})
