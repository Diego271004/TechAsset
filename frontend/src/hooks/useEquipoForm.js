import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { actualizarEquipo, crearEquipo, obtenerEquipo } from '../services/recursosService.js'
import { normalizarCodigo, validarEquipo, validarEquipoEdicion } from '../utils/validators.js'
import { useFormularioDeEntidad } from './useFormularioDeEntidad.js'

export const RUTA_EQUIPOS = '/equipos'

const datosEditables = (valores) => ({
  nombre: valores.nombre.trim(),
  categoria: valores.categoria,
  marca: valores.marca.trim(),
})

const NUEVO = {
  valores: { codigoPatrimonial: '', nombre: '', categoria: '', marca: '' },
  validar: validarEquipo,
  enviar: (valores, opciones) =>
    crearEquipo(
      {
        ...datosEditables(valores),
        codigoPatrimonial: normalizarCodigo(valores.codigoPatrimonial),
      },
      opciones,
    ),
}

// El código patrimonial y el estado no se cambian aquí.
const EDICION = {
  valores: { nombre: '', categoria: '', marca: '' },
  validar: validarEquipoEdicion,
  enviar: (id, valores, opciones) => actualizarEquipo(id, datosEditables(valores), opciones),
}

const aValores = ({ nombre, categoria, marca }) => ({ nombre, categoria, marca })
const MENSAJES_EQUIPO = {
  registrado: TEXTOS_EQUIPO.equipoRegistrado,
  actualizado: TEXTOS_EQUIPO.equipoActualizado,
}

/** Registrar (sin id) o editar (con id) un equipo. */
export const useEquipoForm = (id) =>
  useFormularioDeEntidad({
    id,
    nuevo: NUEVO,
    edicion: EDICION,
    cargar: obtenerEquipo,
    aValores,
    rutaListado: RUTA_EQUIPOS,
    mensajes: MENSAJES_EQUIPO,
  })
