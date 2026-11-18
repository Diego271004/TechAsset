import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CampoContrasena from './CampoContrasena.jsx'
import PasswordInput from './PasswordInput.jsx'

function Campo({ permitirGenerar = false, inicial = '' }) {
  const [valor, setValor] = useState(inicial)
  return (
    <CampoContrasena
      id="contrasena"
      nombre="contrasena"
      etiqueta="Contraseña inicial"
      valor={valor}
      onChange={(e) => setValor(e.target.value)}
      permitirGenerar={permitirGenerar}
    />
  )
}

function Simple() {
  const [valor, setValor] = useState('')
  const [mostrando, setMostrando] = useState(false)
  return (
    <PasswordInput
      id="clave"
      nombre="clave"
      etiqueta="Contraseña"
      valor={valor}
      onChange={(e) => setValor(e.target.value)}
      mostrando={mostrando}
      onAlternar={() => setMostrando((m) => !m)}
      autoComplete="current-password"
    />
  )
}

const campo = () => screen.getByLabelText('Contraseña inicial')
const requisitos = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((li) => li.textContent)

afterEach(() => vi.unstubAllGlobals())

describe('CampoContrasena: requisitos y fortaleza', () => {
  it('muestra los requisitos antes de escribir, todos pendientes, y el campo los referencia por nombre', () => {
    render(<Campo />)
    expect(requisitos()).toEqual([
      'Entre 8 y 72 caracteres (pendiente)',
      'Al menos una letra (pendiente)',
      'Al menos un número (pendiente)',
    ])
    expect(screen.getByRole('status')).toHaveTextContent(
      '0 de 3 requisitos. Fortaleza: Sin escribir.',
    )
  })

  it('marca cada requisito en vivo con texto (no solo color) y resume en un único aria-live educado', async () => {
    render(<Campo />)
    await userEvent.type(campo(), 'abc')
    expect(requisitos()[1]).toContain('(cumple)')
    expect(requisitos()[2]).toContain('(pendiente)')
    const resumen = screen.getByRole('status')
    expect(resumen).toHaveAttribute('aria-live', 'polite')
    expect(resumen).toHaveTextContent('1 de 3 requisitos. Fortaleza: Débil.')
    await userEvent.type(campo(), 'Zq81m')
    expect(requisitos().every((t) => t.includes('(cumple)'))).toBe(true)
    expect(resumen).toHaveTextContent('3 de 3 requisitos. Fortaleza: Aceptable.')
  })

  it('el indicador de fortaleza escribe el nivel y da un consejo concreto', async () => {
    render(<Campo />)
    await userEvent.type(campo(), 'una frase larga de oficina 2026')
    expect(screen.getByText('Fuerte')).toBeInTheDocument()
    expect(screen.getByText(/gestor de contraseñas/)).toBeInTheDocument()
  })

  it('el campo admite pegar y declara new-password para los gestores de contraseñas', async () => {
    render(<Campo />)
    expect(campo()).toHaveAttribute('autocomplete', 'new-password')
    await userEvent.click(campo())
    await userEvent.paste('Pegada2026')
    expect(campo()).toHaveValue('Pegada2026')
  })
})

describe('CampoContrasena: generar y copiar (Administrador)', () => {
  it('«Generar contraseña segura» rellena una contraseña fuerte y la deja visible', async () => {
    render(<Campo permitirGenerar />)
    await userEvent.click(screen.getByRole('button', { name: 'Generar contraseña segura' }))
    expect(campo()).toHaveAttribute('type', 'text')
    expect(campo().value).toHaveLength(16)
    expect(screen.getByRole('status')).toHaveTextContent('Fortaleza: Fuerte')
  })

  it('«Copiar» está deshabilitado sin contraseña y copia al portapapeles cuando la hay', async () => {
    const escribir = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: escribir } })
    render(<Campo permitirGenerar />)
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Generar contraseña segura' }))
    await userEvent.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(escribir).toHaveBeenCalledWith(campo().value)
  })

  it('sin permitirGenerar no aparecen los botones', () => {
    render(<Campo />)
    expect(screen.queryByRole('button', { name: 'Generar contraseña segura' })).toBeNull()
  })
})

describe('PasswordInput: mostrar y ocultar', () => {
  it('la etiqueta del botón cambia y el campo alterna entre password y text', async () => {
    render(<Simple />)
    const campoClave = screen.getByLabelText('Contraseña')
    expect(campoClave).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(campoClave).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBeInTheDocument()
  })

  it('con el puntero el foco vuelve al campo y el cursor queda donde estaba', async () => {
    render(<Simple />)
    const campoClave = screen.getByLabelText('Contraseña')
    await userEvent.type(campoClave, 'abcdef')
    campoClave.setSelectionRange(2, 2)
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(campoClave).toHaveFocus()
    expect(campoClave.selectionStart).toBe(2)
    expect(campoClave.selectionEnd).toBe(2)
  })

  it('con el teclado el foco se queda en el botón y se alcanza con Tab', async () => {
    render(<Simple />)
    await userEvent.tab()
    await userEvent.type(screen.getByLabelText('Contraseña'), 'abc')
    await userEvent.tab()
    const boton = screen.getByRole('button', { name: 'Mostrar contraseña' })
    expect(boton).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveFocus()
  })

  it('avisa de Bloq Mayús con texto y deja de avisar al salir del campo', async () => {
    render(<Simple />)
    const campoClave = screen.getByLabelText('Contraseña')
    campoClave.focus()
    fireEvent.keyDown(campoClave, { key: 'A', modifierCapsLock: true })
    expect(screen.getByText('Bloq Mayús está activado.')).toBeInTheDocument()
    fireEvent.blur(campoClave)
    expect(screen.queryByText('Bloq Mayús está activado.')).toBeNull()
  })
})
