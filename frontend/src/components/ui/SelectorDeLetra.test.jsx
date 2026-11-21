import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CLAVE_LETRA } from '../../hooks/useTamanoLetra.js'
import SelectorDeLetra from './SelectorDeLetra.jsx'

const limpiar = () => {
  delete document.documentElement.dataset.letra
  localStorage.clear()
}
beforeEach(limpiar)
afterEach(limpiar)

const boton = (nombre = /^Tamaño de letra: /) => screen.getByRole('button', { name: nombre })
const opcion = (nombre) => screen.getByRole('radio', { name: nombre })

describe('SelectorDeLetra: el botón «Aa»', () => {
  it('es UN solo botón cuyo nombre incluye el valor actual, y el menú está cerrado', () => {
    render(<SelectorDeLetra />)

    expect(boton()).toHaveAccessibleName('Tamaño de letra: Normal')
    expect(boton()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('arranca con el tamaño que ya puso index.html en <html>', () => {
    document.documentElement.dataset.letra = 'muy-grande'

    render(<SelectorDeLetra />)

    expect(boton()).toHaveAccessibleName('Tamaño de letra: Muy grande')
  })

  it('el botón mide al menos 44 px (objetivo táctil) y el menú tiene el foco visible definido', () => {
    const css = readFileSync(resolve(__dirname, 'SelectorDeLetra.module.css'), 'utf8')
    expect(css).toMatch(/\.boton \{[^}]*min-width: var\(--alto-control\)/)
    expect(css).toMatch(/\.boton \{[^}]*min-height: var\(--alto-control\)/)
    expect(css).toMatch(/\.opcion \{[^}]*min-height: var\(--alto-control\)/)
    expect(css).toMatch(/\.boton:focus-visible/)
  })
})

describe('SelectorDeLetra: el menú de opciones', () => {
  it('al activarlo se despliega un grupo de radio con las tres opciones y la actual marcada, con el foco en ella', async () => {
    render(<SelectorDeLetra />)

    await userEvent.click(boton())

    const grupo = screen.getByRole('radiogroup', { name: 'Tamaño de letra' })
    expect(grupo).toBeInTheDocument()
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual([
      'Normal',
      'Grande',
      'Muy grande',
    ])
    expect(opcion('Normal')).toBeChecked()
    expect(opcion('Grande')).not.toBeChecked()
    expect(opcion('Normal')).toHaveFocus()
    expect(boton()).toHaveAttribute('aria-expanded', 'true')
    expect(boton()).toHaveAttribute('aria-controls', grupo.id)
  })

  it('elegir una opción cambia el tamaño en <html>, lo guarda, actualiza el nombre, cierra el menú y devuelve el foco al botón', async () => {
    render(<SelectorDeLetra />)
    await userEvent.click(boton())

    await userEvent.click(opcion('Grande'))

    expect(document.documentElement.dataset.letra).toBe('grande')
    expect(localStorage.getItem(CLAVE_LETRA)).toBe('grande')
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(boton()).toHaveAccessibleName('Tamaño de letra: Grande')
    expect(boton()).toHaveFocus()
  })

  it('al volver a «Normal» quita data-letra de <html>', async () => {
    document.documentElement.dataset.letra = 'muy-grande'
    render(<SelectorDeLetra />)
    await userEvent.click(boton())
    expect(opcion('Muy grande')).toBeChecked()

    await userEvent.click(opcion('Normal'))

    expect(document.documentElement.dataset.letra).toBeUndefined()
    expect(localStorage.getItem(CLAVE_LETRA)).toBe('normal')
  })
})

describe('SelectorDeLetra: solo teclado', () => {
  it('Enter abre el menú; las flechas mueven el foco (con vuelta al otro extremo); Enter elige', async () => {
    render(<SelectorDeLetra />)
    boton().focus()

    await userEvent.keyboard('{Enter}')
    expect(opcion('Normal')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(opcion('Grande')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(opcion('Muy grande')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}') // da la vuelta
    expect(opcion('Normal')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}') // y hacia atrás
    expect(opcion('Muy grande')).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    expect(document.documentElement.dataset.letra).toBe('muy-grande')
    expect(boton()).toHaveFocus()
  })

  it('Inicio y Fin saltan a la primera y a la última opción; Espacio también elige', async () => {
    render(<SelectorDeLetra />)
    await userEvent.click(boton())

    await userEvent.keyboard('{End}')
    expect(opcion('Muy grande')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(opcion('Normal')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown} ')

    expect(document.documentElement.dataset.letra).toBe('grande')
  })

  it('Escape cierra el menú sin cambiar nada y devuelve el foco al botón', async () => {
    render(<SelectorDeLetra />)
    await userEvent.click(boton())
    await userEvent.keyboard('{ArrowDown}')

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(boton()).toHaveFocus()
    expect(document.documentElement.dataset.letra).toBeUndefined()
  })

  it('solo la opción actual está en el orden de Tab (tabindex 0) y las otras se alcanzan con flechas (tabindex -1)', async () => {
    render(<SelectorDeLetra />)
    await userEvent.click(boton())

    expect(opcion('Normal')).toHaveAttribute('tabindex', '0')
    expect(opcion('Grande')).toHaveAttribute('tabindex', '-1')
    expect(opcion('Muy grande')).toHaveAttribute('tabindex', '-1')
  })
})

describe('SelectorDeLetra: cerrar sin elegir', () => {
  it('un clic fuera cierra el menú', async () => {
    render(
      <>
        <SelectorDeLetra />
        <p>Otra parte de la página</p>
      </>,
    )
    await userEvent.click(boton())

    await userEvent.click(screen.getByText('Otra parte de la página'))

    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('salir con Tab cierra el menú y el foco sigue su camino (no vuelve al botón)', async () => {
    render(
      <>
        <SelectorDeLetra />
        <button type="button">Siguiente control</button>
      </>,
    )
    await userEvent.click(boton())

    await userEvent.tab() // desde la única opción en el orden de Tab: sale del conjunto

    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente control' })).toHaveFocus()
  })

  it('con el almacenamiento bloqueado sigue funcionando', async () => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new Error('bloqueado')
    }
    try {
      render(<SelectorDeLetra />)
      await userEvent.click(boton())
      await userEvent.click(opcion('Muy grande'))
      expect(document.documentElement.dataset.letra).toBe('muy-grande')
    } finally {
      Storage.prototype.setItem = original
    }
  })
})
