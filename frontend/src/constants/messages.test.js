import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MENSAJES, MENSAJES_DE_SESION, TEXTOS, mensajeDominioNoInstitucional } from './messages.js'

// Los mensajes del backend se reparten en MENSAJES y en MENSAJES_DE_SESION (lo añadido por la sesión): juntos son el espejo completo.
const ESPEJO = { ...MENSAJES, ...MENSAJES_DE_SESION }

// Los mensajes del frontend deben ser idénticos a los del backend (una sola fuente de verdad en cada lado).
const RUTA_CS = resolve(__dirname, '../../../backend/TechAsset.Domain/Common/MensajesValidacion.cs')
const aMinuscula = (nombre) => nombre.charAt(0).toLowerCase() + nombre.slice(1)

function leerConstantesDelBackend() {
  const codigo = readFileSync(RUTA_CS, 'utf8')
  const constantes = {}
  for (const [, nombre, texto] of codigo.matchAll(/public const string (\w+)\s*=\s*"([^"]*)";/g)) {
    constantes[aMinuscula(nombre)] = texto
  }
  return constantes
}

describe('mensajes del frontend y del backend', () => {
  const backend = leerConstantesDelBackend()

  it('el backend define mensajes (la lectura del archivo funciona)', () => {
    expect(Object.keys(backend).length).toBeGreaterThan(15)
  })

  it.each(Object.entries(ESPEJO))(
    '"%s" es idéntico al de MensajesValidacion.cs',
    (clave, texto) => {
      expect(backend[clave], `falta ${clave} en MensajesValidacion.cs`).toBe(texto)
    },
  )

  it('todos los mensajes del backend existen también en el frontend', () => {
    const faltantes = Object.keys(backend).filter((clave) => !(clave in ESPEJO))
    expect(faltantes).toEqual([])
  })

  it('el mensaje de dominio no institucional es idéntico al del backend', () => {
    const codigo = readFileSync(RUTA_CS, 'utf8')
    expect(codigo).toContain('$"Usa tu correo institucional (termina en @{dominio}).";')
    expect(mensajeDominioNoInstitucional('innovatech.com.pe')).toBe(
      'Usa tu correo institucional (termina en @innovatech.com.pe).',
    )
  })

  it('ningún mensaje es ambiguo ni está vacío', () => {
    for (const texto of Object.values(ESPEJO)) {
      expect(texto.trim()).not.toBe('')
      expect(['Error', 'Datos incorrectos']).not.toContain(texto)
    }
  })
})

describe('textos de la interfaz con literales explícitos', () => {
  it('estados vacíos y textos orientadores con literales directos', () => {
    expect(TEXTOS.noHayDatos).toBe('Todavía no hay registros.')
  })

  it('ayudas, avisos y microcopy humano con literales directos', () => {
    expect(TEXTOS.nombreProducto).toBe('TechAsset')
    expect(TEXTOS.ayudaCorreo).toBe('Ejemplo: nombre.apellido@innovatech.com.pe')
    expect(TEXTOS.ayudaSoporte).toBe(
      'Comunícate con Soporte TI de Innovatech para que la restablezcan.',
    )
    expect(TEXTOS.menuAbrir).toBe('Menú')
    expect(TEXTOS.menuCerrar).toBe('Cerrar menú')
    expect(TEXTOS.menuContraer).toBe('Contraer menú')
    expect(TEXTOS.menuExpandir).toBe('Expandir menú')
  })
})
