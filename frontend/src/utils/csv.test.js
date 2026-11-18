import { describe, expect, it, vi } from 'vitest'
import { aCsv, celdaCsv, descargarCsv } from './csv.js'

describe('celdaCsv', () => {
  it.each([
    ['=SUMA(A1:A9)', "'=SUMA(A1:A9)"],
    ['+51 999 111 222', "'+51 999 111 222"],
    ['-cmd', "'-cmd"],
    ['@usuario', "'@usuario"],
    ['\tcon tabulación', "'\tcon tabulación"],
  ])('neutraliza el texto que Excel tomaría por fórmula: %s', (entrada, esperado) => {
    expect(celdaCsv(entrada)).toBe(esperado)
  })

  it('no toca un texto normal ni uno que solo contiene el signo en medio', () => {
    expect(celdaCsv('Laptop Latitude 5440')).toBe('Laptop Latitude 5440')
    expect(celdaCsv('INV-0001')).toBe('INV-0001')
    expect(celdaCsv('a=b')).toBe('a=b')
  })

  it('encierra entre comillas lo que lleva coma, comilla o salto de línea, y duplica las comillas', () => {
    expect(celdaCsv('Ventas, Lima')).toBe('"Ventas, Lima"')
    expect(celdaCsv('dijo "hola"')).toBe('"dijo ""hola"""')
    expect(celdaCsv('línea 1\nlínea 2')).toBe('"línea 1\nlínea 2"')
  })

  it('combina las dos protecciones: fórmula y comas', () => {
    expect(celdaCsv('=1+1, y más')).toBe('"\'=1+1, y más"')
  })

  it('los números pasan como números (un -5 no es texto del usuario) y lo vacío queda vacío', () => {
    expect(celdaCsv(-5)).toBe('-5')
    expect(celdaCsv(0)).toBe('0')
    expect(celdaCsv(null)).toBe('')
    expect(celdaCsv(undefined)).toBe('')
  })
})

describe('aCsv', () => {
  const columnas = [
    { titulo: 'Código', valor: (f) => f.codigo },
    { titulo: 'Área', valor: (f) => f.area },
  ]

  it('empieza con la marca BOM de UTF-8 para que Excel respete los acentos', () => {
    expect(aCsv(columnas, []).startsWith('﻿')).toBe(true)
  })

  it('escribe el encabezado y una línea por fila, con CRLF y acentos intactos', () => {
    const texto = aCsv(columnas, [
      { codigo: 'INV-0001', area: 'Logística' },
      { codigo: '=HYPERLINK("x")', area: 'Recursos Humanos' },
    ])
    expect(texto).toBe(
      '﻿Código,Área\r\nINV-0001,Logística\r\n"\'=HYPERLINK(""x"")",Recursos Humanos\r\n',
    )
  })
})

describe('descargarCsv', () => {
  it('crea un enlace de descarga con el nombre pedido, lo pulsa y libera la dirección', () => {
    const crear = vi.fn(() => 'blob:prueba')
    const liberar = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: crear, revokeObjectURL: liberar })
    const pulsar = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      expect(this.download).toBe('equipos.csv')
      expect(this.href).toBe('blob:prueba')
    })

    descargarCsv('equipos.csv', '﻿a\r\n')

    expect(crear).toHaveBeenCalledOnce()
    expect(pulsar).toHaveBeenCalledOnce()
    expect(liberar).toHaveBeenCalledWith('blob:prueba')
    expect(document.querySelector('a[download]')).toBeNull()
    pulsar.mockRestore()
    vi.unstubAllGlobals()
  })
})
