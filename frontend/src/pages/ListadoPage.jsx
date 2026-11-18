import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import ChipsDeFiltros from '../components/ui/ChipsDeFiltros.jsx'
import PieDeLista from '../components/PieDeLista/PieDeLista.jsx'
import BarraDeBusqueda from '../components/ui/BarraDeBusqueda.jsx'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import AvisoDeError from '../components/AvisoDeError/AvisoDeError.jsx'
import EsqueletoDeLista from '../components/ui/EsqueletoDeLista.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import TableList from '../components/ui/TableList.jsx'
import VacioDeListado from '../components/ui/VacioDeListado.jsx'
import { TEXTOS } from '../constants/messages.js'
import { useAvisos } from '../context/AvisosContext.jsx'
import { isoAFecha } from '../utils/fechas.js'

/** Los filtros activos de la barra de búsqueda como chips: el texto escrito y cada filtro con valor. */
function chipsDe(busqueda, listado) {
  if (!busqueda) return []
  const chips = []
  if (listado.texto.trim())
    chips.push({ clave: 'texto', etiqueta: TEXTOS.busquedaChip, valor: listado.texto.trim() })
  for (const filtro of busqueda.filtros ?? []) {
    const valor = listado.filtros[filtro.clave]
    if (!valor) continue
    const legible =
      filtro.tipo === 'fecha'
        ? isoAFecha(valor)
        : (filtro.opciones?.find((opcion) => opcion.valor === valor)?.etiqueta ?? valor)
    chips.push({ clave: filtro.clave, etiqueta: filtro.etiqueta, valor: legible })
  }
  return chips
}

/** Las opciones de «Ordenar por» (móvil) salen de las columnas que se pueden ordenar. */
function ordenesDe(columnas) {
  return columnas
    .filter((columna) => columna.ordenable)
    .flatMap((columna) => [
      { valor: `${columna.ordenable}:asc`, etiqueta: `${columna.titulo}: ascendente` },
      { valor: `${columna.ordenable}:desc`, etiqueta: `${columna.titulo}: descendente` },
    ])
}

/**
 * Pantalla de listado (Usuarios, Equipos y Préstamos comparten esta estructura): cabecera con acciones, controles de
 * búsqueda y filtros, el total y los filtros activos como chips, la tabla ordenable y paginada en el servidor y sus tres estados (cargando, error con «Reintentar» y vacío).
 * El mensaje de éxito con que se vuelve de un formulario (state.exito del router) se muestra como aviso y se quita del
 * historial, para que recargar la página no lo repita.
 *  - listado: lo que devuelve useListado ({ datos, cargando, error, recargar, pagina, setPagina, tamano, ... }).
 *  - busqueda: { id, etiqueta, ayuda, filtros } arma la barra de búsqueda y filtros (ver BarraDeBusqueda); `controles` es la alternativa a medida.
 *  - pestanas: un grupo de pestañas (por ejemplo el estado de los préstamos) que va sobre la barra de búsqueda.
 *  - vacio: contenido cuando no hay filas, o { conFiltros, sinFiltros, accion } para el estado vacío estándar (ver VacioDeListado).
 */
export default function ListadoPage({
  titulo,
  resumen = null,
  acciones = null,
  busqueda = null,
  pestanas = null,
  controles = null,
  listado,
  columnas,
  vacio,
  alerta = null,
  extra = null,
}) {
  const navigate = useNavigate()
  const { state, pathname } = useLocation()
  const { avisar } = useAvisos()
  const avisadoRef = useRef(false)
  const { datos, cargando, error, recargar, setPagina, tamano } = listado

  useEffect(() => {
    if (!state?.exito || avisadoRef.current) return
    avisadoRef.current = true
    avisar(state.exito)
    navigate(pathname, { replace: true, state: null })
  }, [state, avisar, navigate, pathname])

  return (
    <>
      <PageHeader
        titulo={titulo}
        subtitulo={!cargando && !error && resumen ? resumen(datos) : null}
        acciones={acciones}
      />
      {pestanas}
      {busqueda ? (
        <BarraDeBusqueda {...busqueda} listado={listado} ordenes={ordenesDe(columnas)} />
      ) : (
        controles
      )}
      {alerta && <AlertMessage tipo={alerta.tipo}>{alerta.mensaje}</AlertMessage>}
      {error && <AvisoDeError mensaje={error} alReintentar={recargar} />}
      {listado.cargado && !error && (
        <ChipsDeFiltros
          total={datos.total}
          chips={chipsDe(busqueda, listado)}
          alQuitar={(clave) =>
            clave === 'texto' ? listado.buscar('') : listado.filtrar(clave, '')
          }
          alLimpiar={listado.limpiar}
        />
      )}
      {cargando ? (
        <EsqueletoDeLista texto={TEXTOS.cargando} />
      ) : (
        !error &&
        (datos.elementos.length === 0 ? (
          vacio.conFiltros ? (
            <VacioDeListado
              listado={listado}
              mensajeConFiltros={vacio.conFiltros}
              mensajeSinFiltros={vacio.sinFiltros}
              accion={vacio.accion}
              ilustracion={vacio.ilustracion}
            />
          ) : (
            vacio
          )
        ) : (
          <>
            <TableList
              titulo={titulo}
              columnas={columnas}
              filas={datos.elementos}
              orden={listado.orden}
              direccion={listado.direccion}
              alOrdenar={listado.ordenar}
            />
            <PieDeLista pagina={{ ...datos, tamano, alCambiar: setPagina }} />
          </>
        ))
      )}
      {extra}
    </>
  )
}
