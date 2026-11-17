import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

process.env.CLAVE_PRUEBA = process.env.CLAVE_PRUEBA || 'Prueba!123'
const { destinoSeguro, CARPETA_EVIDENCIAS } = await import('./lib.mjs')

test('un destino fuera de la carpeta de evidencias se redirige a ella', () => {
  assert.equal(destinoSeguro(['docs/otra-carpeta']), CARPETA_EVIDENCIAS)
})

test('permite la carpeta de evidencias y sus subcarpetas', () => {
  assert.equal(destinoSeguro([CARPETA_EVIDENCIAS]), CARPETA_EVIDENCIAS)
  const sub = resolve(CARPETA_EVIDENCIAS, 'accesibilidad')
  assert.equal(destinoSeguro([sub]), sub)
})
