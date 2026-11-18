import { describe, expect, it } from 'vitest'
import { esUuid } from './identificadores.js'

describe('esUuid', () => {
  it.each(['2f6d8c1e-3b4a-4c5d-8e9f-0a1b2c3d4e5f', '2F6D8C1E-3B4A-4C5D-8E9F-0A1B2C3D4E5F'])(
    'acepta %s',
    (valor) => expect(esUuid(valor)).toBe(true),
  )

  it.each([
    2,
    null,
    undefined,
    '',
    '2',
    '2f6d8c1e-3b4a-4c5d-8e9f',
    'zzzzzzzz-3b4a-4c5d-8e9f-0a1b2c3d4e5f',
  ])('rechaza %s', (valor) => expect(esUuid(valor)).toBe(false))
})
