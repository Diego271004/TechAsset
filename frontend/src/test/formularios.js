import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RESULTADO } from '../services/llamarApi.js'
import { hoyEnLima, isoAFecha, parsearFecha } from '../utils/fechas.js'

// Resultados de la API tal como los entrega llamarApi, para simular las respuestas en las pruebas de pantallas.
export const exito = (data) => ({ tipo: RESULTADO.exito, data })
export const invalido = (errores) => ({ tipo: RESULTADO.datosInvalidos, errores })
export const conflicto = (mensaje, codigo, campo) => ({
  tipo: RESULTADO.conflicto,
  mensaje,
  codigo,
  campo,
})
export const sinPermiso = () => ({ tipo: RESULTADO.sinPermiso })
export const pagina = (elementos, total = elementos.length) => ({
  elementos,
  total,
  pagina: 1,
  tamanoPagina: 10,
})

export const escribir = (etiqueta, texto) => userEvent.type(screen.getByLabelText(etiqueta), texto)
export const pulsar = (nombre) => userEvent.click(screen.getByRole('button', { name: nombre }))

/** Una petición que queda pendiente hasta que la prueba la resuelva (estado «procesando»). */
export function peticionPendiente(mock) {
  let resolver
  const promesa = new Promise((resolverPromesa) => {
    resolver = resolverPromesa
  })
  mock.mockReturnValue(promesa)
  return resolver
}

/** El mensaje de error de un campo: el párrafo asociado a él con aria-describedby, con su icono. */
export function errorDe(etiqueta) {
  const campo = screen.getByLabelText(etiqueta)
  const ids = (campo.getAttribute('aria-describedby') ?? '').split(' ')
  return ids.map((id) => document.getElementById(id)).find((nodo) => nodo?.id.endsWith('-error'))
}

/** dd/mm/aaaa de hoy (Lima) más `dias`. */
export function fechaEn(dias) {
  const { dia, mes, anio } = parsearFecha(hoyEnLima())
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias))
  return isoAFecha(fecha.toISOString().slice(0, 10))
}

export const isoDe = (texto) => texto.split('/').reverse().join('-')
