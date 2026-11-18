import { TEXTOS } from '../constants/messages.js'
import { TEXTOS_MOVIMIENTO } from '../constants/textosSalida.js'
import { useListado } from '../hooks/useListado.js'
import { listarMovimientos } from '../services/recursosService.js'
import { fechaHoraEnLima } from '../utils/fechas.js'
import ListadoPage from './ListadoPage.jsx'
import estilos from './Listados.module.css'

const OPCIONES_ENTIDAD = Object.entries(TEXTOS_MOVIMIENTO.entidades).map(([valor, etiqueta]) => ({
  valor,
  etiqueta,
}))

/** Historial de movimientos (RF-17): qué se creó o cambió, quién lo hizo y cuándo. Solo el Administrador. */
export default function MovimientosPage() {
  const listado = useListado({ listar: listarMovimientos, claves: ['entidad', 'desde', 'hasta'] })

  const columnas = [
    {
      clave: 'fechaHora',
      ordenable: 'fecha',
      titulo: TEXTOS_MOVIMIENTO.columnaFecha,
      render: (movimiento) => fechaHoraEnLima(movimiento.fechaHora),
    },
    { clave: 'actorNombre', ordenable: 'actor', titulo: TEXTOS_MOVIMIENTO.columnaActor },
    {
      clave: 'entidad',
      ordenable: 'entidad',
      titulo: TEXTOS_MOVIMIENTO.columnaEntidad,
      render: (movimiento) => TEXTOS_MOVIMIENTO.entidades[movimiento.entidad] ?? movimiento.entidad,
    },
    { clave: 'accion', ordenable: 'accion', titulo: TEXTOS_MOVIMIENTO.columnaAccion },
    {
      clave: 'cambio',
      titulo: TEXTOS_MOVIMIENTO.columnaCambio,
      render: (movimiento) =>
        movimiento.estadoAnterior || movimiento.estadoNuevo
          ? `${movimiento.estadoAnterior ?? 'sin estado'} → ${movimiento.estadoNuevo ?? 'sin estado'}`
          : '',
    },
    {
      clave: 'detalle',
      titulo: TEXTOS_MOVIMIENTO.columnaDetalle,
      render: (movimiento) => <span className={estilos.nota}>{movimiento.detalle ?? ''}</span>,
    },
  ]

  return (
    <ListadoPage
      titulo={TEXTOS_MOVIMIENTO.titulo}
      resumen={(datos) => TEXTOS_MOVIMIENTO.resumen(datos.total)}
      busqueda={{
        id: 'movimientos',
        etiqueta: TEXTOS_MOVIMIENTO.buscar,
        ayuda: TEXTOS_MOVIMIENTO.ayudaBuscar,
        filtros: [
          {
            clave: 'entidad',
            etiqueta: TEXTOS_MOVIMIENTO.filtroEntidad,
            opciones: OPCIONES_ENTIDAD,
            textoVacio: TEXTOS_MOVIMIENTO.todasLasEntidades,
          },
          { clave: 'desde', etiqueta: TEXTOS_MOVIMIENTO.filtroDesde, tipo: 'fecha' },
          { clave: 'hasta', etiqueta: TEXTOS_MOVIMIENTO.filtroHasta, tipo: 'fecha' },
        ],
      }}
      listado={listado}
      columnas={columnas}
      vacio={{
        conFiltros: TEXTOS.sinResultadosConFiltros,
        sinFiltros: TEXTOS_MOVIMIENTO.sinMovimientos,
        ilustracion: 'sinMovimientos',
      }}
    />
  )
}
