import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CLAVE_LETRA } from '../../hooks/useTamanoLetra.js'
import TamanoDeLetra from './TamanoDeLetra.jsx'

const limpiar = () => {
  delete document.documentElement.dataset.letra
  localStorage.clear()
}
beforeEach(limpiar)
afterEach(() => {
  limpiar()
  vi.restoreAllMocks()
})

describe('TamanoDeLetra', () => {
  it('es un grupo con nombre y tres botones; empieza en «Normal»', () => {
    render(<TamanoDeLetra />)
    const grupo = screen.getByRole('group', { name: 'Tamaño de letra' })
    expect(grupo).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^A?\s*Normal$/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: /Grande$/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: /Muy grande$/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('al elegir «Grande» o «Muy grande» lo pone en <html>, lo guarda y marca el botón', async () => {
    render(<TamanoDeLetra />)
    await userEvent.click(screen.getByRole('button', { name: /Grande$/ }))
    expect(document.documentElement.dataset.letra).toBe('grande')
    expect(localStorage.getItem(CLAVE_LETRA)).toBe('grande')
    expect(screen.getByRole('button', { name: /Grande$/ })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: /Muy grande$/ }))
    expect(document.documentElement.dataset.letra).toBe('muy-grande')
    expect(localStorage.getItem(CLAVE_LETRA)).toBe('muy-grande')
  })

  it('volver a «Normal» quita data-letra de <html> y lo recuerda', async () => {
    document.documentElement.dataset.letra = 'grande'
    render(<TamanoDeLetra />)
    expect(screen.getByRole('button', { name: /Grande$/ })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: /Normal$/ }))
    expect(document.documentElement.dataset.letra).toBeUndefined()
    expect(localStorage.getItem(CLAVE_LETRA)).toBe('normal')
  })

  it('un valor desconocido en <html> se trata como normal', () => {
    document.documentElement.dataset.letra = 'gigante'
    render(<TamanoDeLetra />)
    expect(screen.getByRole('button', { name: /Normal$/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('funciona con el teclado y sin almacenamiento no se rompe', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    render(<TamanoDeLetra />)
    screen.getByRole('button', { name: /Muy grande$/ }).focus()
    await userEvent.keyboard('{Enter}')
    expect(document.documentElement.dataset.letra).toBe('muy-grande')
  })
})
