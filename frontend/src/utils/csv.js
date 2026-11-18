const BOM = '﻿'

// Una celda de texto que empieza con estos signos la interpreta Excel como fórmula (inyección de fórmulas).
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/

/**
 * Una celda de CSV. Los textos que empiezan con = + - @ (o tabulación o retorno) se anteponen con un apóstrofo para que
 * Excel los muestre como texto y no los ejecute; las comillas se duplican y la celda se encierra entre comillas si lleva
 * coma, comilla o salto de línea. Los números (ya son números, no texto del usuario) pasan tal cual.
 */
export function celdaCsv(valor) {
  if (valor === null || valor === undefined) return ''
  if (typeof valor === 'number') return String(valor)
  let texto = String(valor)
  if (INICIO_DE_FORMULA.test(texto)) texto = `'${texto}`
  return /[",\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

/**
 * El texto de un CSV listo para guardar: empieza con la marca BOM de UTF-8 (sin ella Excel rompe los acentos) y usa
 * saltos de línea CRLF. `columnas`: [{ titulo, valor(fila) }].
 */
export function aCsv(columnas, filas) {
  const lineas = [
    columnas.map((columna) => celdaCsv(columna.titulo)).join(','),
    ...filas.map((fila) => columnas.map((columna) => celdaCsv(columna.valor(fila))).join(',')),
  ]
  return BOM + lineas.join('\r\n') + '\r\n'
}

/** Descarga `texto` como archivo `nombre` (el navegador abre el cuadro de guardado). */
export function descargarCsv(nombre, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  URL.revokeObjectURL(url)
}
