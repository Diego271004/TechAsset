import { describe, expect, it } from 'vitest'
import { validarContrasenaInicial } from './validators.js'
import { evaluarContrasena, generarContrasena, REQUISITOS_CONTRASENA } from './contrasena.js'

describe('evaluarContrasena', () => {
  it('sin texto no cumple nada y no hay fortaleza', () => {
    const r = evaluarContrasena('')
    expect(r.cumplidos).toBe(0)
    expect(r.fortaleza.texto).toBe('Sin escribir')
  })

  it.each([
    ['abc', 'Débil'],
    ['soloLetrasAqui', 'Débil'],
    ['12345678', 'Débil'],
    ['aaaaaaa1', 'Débil'],
    ['clave2026', 'Aceptable'],
    ['frase larga de oficina 2026', 'Fuerte'],
  ])('%s es %s', (valor, texto) => {
    expect(evaluarContrasena(valor).fortaleza.texto).toBe(texto)
  })

  it('cuenta cada requisito por separado', () => {
    expect(evaluarContrasena('abcdefgh').cumplidos).toBe(2)
    expect(evaluarContrasena('abcdefg1').cumplidos).toBe(3)
  })

  it('el límite superior es el del backend (72)', () => {
    expect(REQUISITOS_CONTRASENA[0].cumple('a1'.repeat(36))).toBe(true)
    expect(REQUISITOS_CONTRASENA[0].cumple('a1'.repeat(37))).toBe(false)
  })

  it('cumplir los tres requisitos coincide con que el validador no marque error', () => {
    for (const valor of ['abc', 'abcdefgh', '12345678', 'abcdefg1', 'x'.repeat(80) + '1']) {
      const completa = evaluarContrasena(valor).cumplidos === REQUISITOS_CONTRASENA.length
      expect(validarContrasenaInicial(valor) === null).toBe(completa)
    }
  })
})

describe('generarContrasena', () => {
  it('genera 16 caracteres con letra y número, y siempre pasa el validador', () => {
    for (let i = 0; i < 50; i += 1) {
      const valor = generarContrasena()
      expect(valor).toHaveLength(16)
      expect(validarContrasenaInicial(valor)).toBeNull()
      expect(evaluarContrasena(valor).fortaleza.texto).toBe('Fuerte')
    }
  })

  it('no repite el mismo resultado ni usa caracteres ambiguos', () => {
    const generadas = new Set(Array.from({ length: 30 }, () => generarContrasena()))
    expect(generadas.size).toBe(30)
    for (const valor of generadas) expect(valor).not.toMatch(/[0O1lI]/)
  })
})
