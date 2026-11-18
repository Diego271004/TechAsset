import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import PieDeLista from '../components/PieDeLista/PieDeLista.jsx'
import BarraDeBusqueda from '../components/ui/BarraDeBusqueda.jsx'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import Button from '../components/ui/Button.jsx'
import EsqueletoDeLista from '../components/ui/EsqueletoDeLista.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import TableList from '../components/ui/TableList.jsx'
import VacioDeListado from '../components/ui/VacioDeListado.jsx'
import { TEXTOS } from '../constants/messages.js'
import { useAvisos } from '../context/AvisosContext.jsx'

/**
 * Pantalla de listado (Usuarios, Equipos y Préstamos comparten esta estructura): cabecera con acciones, controles de
 * búsqueda y filtros, la tabla paginada en el servidor y sus tres estados (cargando, error con «Reintentar» y vacío).
 * El mensaje de éxito con que se vuelve de un formulario (state.exito del router) se muestra como aviso y se quita del
 * historial, para que recargar la página no lo repita.
 *  - listado: lo que devuelve useListado ({ datos, cargando, error, recargar, pagina, setPagina, tamano, ... }).
 *  - busqueda: { id, etiqueta, ayuda, filtros } arma la barra de búsqueda y filtros (ver BarraDeBusqueda); `controles` es la alternativa a medida.
 *  - vacio: contenido cuando no hay filas, o { conFiltros, sinFiltros, accion } para el estado vacío estándar (ver VacioDeListado).
 */
export default function ListadoPage({
  titulo,
  resumen = null,
  acciones = null,
  busqueda = null,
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
      {busqueda ? <BarraDeBusqueda {...busqueda} listado={listado} /> : controles}
      {alerta && <AlertMessage tipo={alerta.tipo}>{alerta.mensaje}</AlertMessage>}
      {error && (
        <AlertMessage tipo="error">
          {error}{' '}
          <Button variante="enlace" onClick={recargar}>
            {TEXTOS.reintentar}
          </Button>
        </AlertMessage>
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
            />
          ) : (
            vacio
          )
        ) : (
          <>
            <TableList titulo={titulo} columnas={columnas} filas={datos.elementos} />
            <PieDeLista pagina={{ ...datos, tamano, alCambiar: setPagina }} />
          </>
        ))
      )}
      {extra}
    </>
  )
}
