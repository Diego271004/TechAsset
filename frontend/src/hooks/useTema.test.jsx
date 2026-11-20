import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CLAVE_TEMA, useTema } from './useTema.js'

/** Un matchMedia falso que deja disparar el cambio de preferencia del sistema operativo. */
function simularSistema() {
  let escuchas = []
  window.matchMedia = vi.fn(() => ({
    matches: false,
    addEventListener: (_tipo, escucha) => escuchas.push(escucha),
    removeEventListener: (_tipo, escucha) => {
      escuchas = escuchas.filter((e) => e !== escucha)
    },
  }))
  return {
    cambiar: (oscuro) => act(() => escuchas.forEach((escucha) => escucha({ matches: oscuro }))),
    escuchas: () => escuchas.length,
  }
}

const limpiar = () => {
  delete document.documentElement.dataset.tema
  localStorage.clear()
}
const matchMediaOriginal = window.matchMedia
beforeEach(limpiar)
afterEach(() => {
  limpiar()
  window.matchMedia = matchMediaOriginal
})

describe('useTema: sigue al sistema operativo mientras no se elija', () => {
  it('sin elección guardada, un cambio del sistema a oscuro y de vuelta a claro se aplica a <html>', () => {
    const sistema = simularSistema()
    const { result } = renderHook(() => useTema())
    expect(result.current[0]).toBe('claro')

    sistema.cambiar(true)
    expect(document.documentElement.dataset.tema).toBe('oscuro')
    expect(result.current[0]).toBe('oscuro')

    sistema.cambiar(false)
    expect(document.documentElement.dataset.tema).toBe('claro')
    expect(result.current[0]).toBe('claro')
  })

  it('si la persona ya eligió un tema con el botón, el sistema no lo cambia', () => {
    const sistema = simularSistema()
    const { result } = renderHook(() => useTema())
    act(() => result.current[1]())
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro')

    sistema.cambiar(false)
    expect(document.documentElement.dataset.tema).toBe('oscuro')
  })

  it('al desmontar deja de escuchar al sistema', () => {
    const sistema = simularSistema()
    const { unmount } = renderHook(() => useTema())
    expect(sistema.escuchas()).toBe(1)
    unmount()
    expect(sistema.escuchas()).toBe(0)
  })

  it('sin matchMedia no se rompe', () => {
    window.matchMedia = undefined
    const { result } = renderHook(() => useTema())
    expect(result.current[0]).toBe('claro')
  })
})
