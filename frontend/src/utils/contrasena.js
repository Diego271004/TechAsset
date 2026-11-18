import { LIMITES } from './validators.js'

/** Requisitos de la contraseña inicial: los mismos que valida el backend (ReglasDeContrasena). */
export const REQUISITOS_CONTRASENA = Object.freeze([
  {
    id: 'longitud',
    texto: `Entre ${LIMITES.contrasenaInicialMinima} y ${LIMITES.contrasenaInicial} caracteres`,
    cumple: (valor) =>
      valor.length >= LIMITES.contrasenaInicialMinima && valor.length <= LIMITES.contrasenaInicial,
  },
  { id: 'letra', texto: 'Al menos una letra', cumple: (valor) => /\p{L}/u.test(valor) },
  { id: 'numero', texto: 'Al menos un número', cumple: (valor) => /\p{Nd}/u.test(valor) },
])

const LONGITUD_FUERTE = 12

export const FORTALEZA = Object.freeze({
  vacia: {
    nivel: 0,
    texto: 'Sin escribir',
    consejo: 'Cuanto más larga, mejor: una frase de varias palabras funciona bien.',
  },
  debil: {
    nivel: 1,
    texto: 'Débil',
    consejo: 'Añade longitud: una frase con varias palabras protege más que un símbolo raro.',
  },
  aceptable: {
    nivel: 2,
    texto: 'Aceptable',
    consejo: `Llega a ${LONGITUD_FUERTE} caracteres o más para que sea fuerte.`,
  },
  fuerte: {
    nivel: 3,
    texto: 'Fuerte',
    consejo: 'Buena elección. Guárdala en un gestor de contraseñas en vez de recordarla.',
  },
})

const esPatronTrivial = (valor) => new Set(valor).size < 4 || /^(0123|1234|abcd|qwer)/i.test(valor)

export function evaluarContrasena(valor = '') {
  const cumplidos = REQUISITOS_CONTRASENA.filter((requisito) => requisito.cumple(valor)).length
  const completa = cumplidos === REQUISITOS_CONTRASENA.length
  let fortaleza = FORTALEZA.vacia
  if (valor !== '') {
    if (!completa || esPatronTrivial(valor)) fortaleza = FORTALEZA.debil
    else fortaleza = valor.length >= LONGITUD_FUERTE ? FORTALEZA.fuerte : FORTALEZA.aceptable
  }
  return { cumplidos, total: REQUISITOS_CONTRASENA.length, fortaleza }
}

// Sin 0/O, 1/l/I: la contraseña se copia, pero también se puede leer en voz alta o teclear a mano.
const LETRAS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
const NUMEROS = '23456789'

function caracterAlAzar(alfabeto) {
  const [azar] = crypto.getRandomValues(new Uint32Array(1))
  return alfabeto[azar % alfabeto.length]
}

export function generarContrasena(longitud = 16) {
  const todos = LETRAS + NUMEROS
  const caracteres = [caracterAlAzar(LETRAS), caracterAlAzar(NUMEROS)]
  while (caracteres.length < longitud) caracteres.push(caracterAlAzar(todos))
  for (let i = caracteres.length - 1; i > 0; i -= 1) {
    const [azar] = crypto.getRandomValues(new Uint32Array(1))
    const j = azar % (i + 1)
    ;[caracteres[i], caracteres[j]] = [caracteres[j], caracteres[i]]
  }
  return caracteres.join('')
}
