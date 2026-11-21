import { useMemo, useState } from 'react'
import AlertMessage from '../components/ui/AlertMessage.jsx'
import Button from '../components/ui/Button.jsx'
import AvisoDeError from '../components/AvisoDeError/AvisoDeError.jsx'
import EsqueletoDeLista from '../components/ui/EsqueletoDeLista.jsx'
import EstadoVacio from '../components/ui/EstadoVacio.jsx'
import EtiquetaCodigo from '../components/ui/EtiquetaCodigo.jsx'
import InsigniaDeEstado from '../components/ui/InsigniaDeEstado.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import PestanasDeEstado from '../components/ui/PestanasDeEstado.jsx'
import TableList from '../components/ui/TableList.jsx'
import Marca from '../components/ui/Marca.jsx'
import { TEXTOS } from '../constants/messages.js'
import { TEXTOS_MARCA } from '../constants/marca.js'
import { ROLES } from '../constants/navegacion.js'
import { TEXTOS_MOVIMIENTO, TEXTOS_REPORTE } from '../constants/textosSalida.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useAvisos } from '../context/AvisosContext.jsx'
import { traerTodasLasFilas, useReporte } from '../hooks/useReporte.js'
import { RESULTADO } from '../services/llamarApi.js'
import { listarEquipos, listarMovimientos, prestamosPorArea } from '../services/recursosService.js'
import { aCsv, descargarCsv } from '../utils/csv.js'
import { fechaHoraEnLima, hoyEnLima } from '../utils/fechas.js'
import estilos from './ReportesPage.module.css'

const LIMITE = TEXTOS_REPORTE.limiteDeFilas

const COLUMNAS_DE_EQUIPOS = [
  {
    clave: 'codigoPatrimonial',
    titulo: 'Código',
    valor: (f) => f.codigoPatrimonial,
    render: (f) => <EtiquetaCodigo codigo={f.codigoPatrimonial} />,
  },
  { clave: 'nombre', titulo: 'Nombre', valor: (f) => f.nombre },
  { clave: 'categoria', titulo: 'Categoría', valor: (f) => f.categoria },
  { clave: 'marca', titulo: 'Marca', valor: (f) => f.marca },
  {
    clave: 'estado',
    titulo: 'Estado',
    valor: (f) => f.estado,
    render: (f) => <InsigniaDeEstado estado={f.estado} />,
  },
]

/**
 * Los reportes del caso. Cada uno sabe cómo traer sus filas y qué columnas lleva; la pantalla, el CSV y la vista imprimible
 * usan las mismas columnas, así que lo que se ve es lo que se exporta.
 */
const REPORTES = [
  {
    clave: 'disponibles',
    titulo: TEXTOS_REPORTE.disponibles,
    descripcion: TEXTOS_REPORTE.descripcionDisponibles,
    archivo: 'equipos-disponibles',
    obtener: () => traerTodasLasFilas(listarEquipos, { estado: 'Disponible' }, LIMITE),
    columnas: COLUMNAS_DE_EQUIPOS,
  },
  {
    clave: 'prestados',
    titulo: TEXTOS_REPORTE.prestados,
    descripcion: TEXTOS_REPORTE.descripcionPrestados,
    archivo: 'equipos-prestados',
    obtener: () => traerTodasLasFilas(listarEquipos, { estado: 'Prestado' }, LIMITE),
    columnas: COLUMNAS_DE_EQUIPOS,
  },
  {
    clave: 'por-area',
    titulo: TEXTOS_REPORTE.porArea,
    descripcion: TEXTOS_REPORTE.descripcionPorArea,
    archivo: 'prestamos-por-area',
    obtener: async () => {
      const resultado = await prestamosPorArea()
      return resultado?.tipo === RESULTADO.exito
        ? { tipo: RESULTADO.exito, data: { filas: resultado.data, truncado: false } }
        : resultado
    },
    columnas: [
      { clave: 'area', titulo: 'Área', valor: (f) => f.area },
      {
        clave: 'totalPrestamos',
        titulo: 'Préstamos',
        valor: (f) => f.totalPrestamos,
        alineacion: 'derecha',
      },
    ],
    claveFila: 'area',
  },
  {
    clave: 'movimientos',
    titulo: TEXTOS_REPORTE.movimientos,
    descripcion: TEXTOS_REPORTE.descripcionMovimientos,
    archivo: 'movimientos',
    soloAdministrador: true,
    obtener: () => traerTodasLasFilas(listarMovimientos, {}, LIMITE),
    columnas: [
      {
        clave: 'fechaHora',
        titulo: TEXTOS_MOVIMIENTO.columnaFecha,
        valor: (f) => fechaHoraEnLima(f.fechaHora),
      },
      { clave: 'actorNombre', titulo: TEXTOS_MOVIMIENTO.columnaActor, valor: (f) => f.actorNombre },
      {
        clave: 'entidad',
        titulo: TEXTOS_MOVIMIENTO.columnaEntidad,
        valor: (f) => TEXTOS_MOVIMIENTO.entidades[f.entidad] ?? f.entidad,
      },
      { clave: 'accion', titulo: TEXTOS_MOVIMIENTO.columnaAccion, valor: (f) => f.accion },
      { clave: 'estadoAnterior', titulo: 'Estado anterior', valor: (f) => f.estadoAnterior },
      { clave: 'estadoNuevo', titulo: 'Estado nuevo', valor: (f) => f.estadoNuevo },
      { clave: 'detalle', titulo: TEXTOS_MOVIMIENTO.columnaDetalle, valor: (f) => f.detalle },
    ],
  },
]

function ReporteElegido({ reporte, persona }) {
  const { avisar } = useAvisos()
  const { filas, truncado, cargando, error, recargar } = useReporte(reporte.obtener)
  const columnas = reporte.columnas.map(({ clave, titulo, render, alineacion, valor }) => ({
    clave,
    titulo,
    alineacion,
    render: render ?? ((fila) => valor(fila) ?? ''),
  }))

  const exportar = () => {
    descargarCsv(`${reporte.archivo}.csv`, aCsv(reporte.columnas, filas))
    avisar(TEXTOS_REPORTE.exportado(filas.length))
  }

  return (
    <section aria-labelledby="titulo-del-reporte" className={estilos.reporte}>
      <div className={estilos.cabeceraImpresion} aria-hidden="true">
        <Marca variante="horizontal" tamano={160} fondo="claro" decorativa />
        <span className={estilos.subtituloImpresion}>{TEXTOS_MARCA.impresionEncabezado}</span>
      </div>
      <div className={estilos.encabezado}>
        <div>
          <h2 id="titulo-del-reporte" className={estilos.titulo}>
            {reporte.titulo}
          </h2>
          <p className={estilos.descripcion}>{reporte.descripcion}</p>
        </div>
        <div className={estilos.acciones}>
          <Button variante="secundario" onClick={() => window.print()} deshabilitado={cargando}>
            {TEXTOS_REPORTE.imprimir}
          </Button>
          <Button onClick={exportar} deshabilitado={cargando || filas.length === 0}>
            {TEXTOS_REPORTE.exportar}
          </Button>
        </div>
      </div>
      <p className={estilos.generado}>{TEXTOS_REPORTE.generadoEl(hoyEnLima(), persona)}</p>
      {error && <AvisoDeError mensaje={error} alReintentar={recargar} />}
      {truncado && <AlertMessage tipo="aviso">{TEXTOS_REPORTE.truncado(LIMITE)}</AlertMessage>}
      {cargando ? (
        <EsqueletoDeLista texto={TEXTOS.cargando} />
      ) : (
        !error &&
        (filas.length === 0 ? (
          <EstadoVacio mensaje={TEXTOS_REPORTE.sinFilas} />
        ) : (
          <>
            <p role="status" className={estilos.total}>
              {TEXTOS_REPORTE.filas(filas.length)}
            </p>
            <TableList
              titulo={reporte.titulo}
              columnas={columnas}
              filas={filas}
              claveFila={reporte.claveFila ?? 'id'}
            />
          </>
        ))
      )}
    </section>
  )
}

/** Reportes (RF-14 a RF-17): consultas de equipos disponibles y prestados, préstamos por área y movimientos, con CSV e impresión. */
export default function ReportesPage() {
  const { sesion } = useAuth()
  const disponibles = useMemo(
    () =>
      REPORTES.filter(
        (reporte) => !reporte.soloAdministrador || sesion.rol === ROLES.administrador,
      ),
    [sesion.rol],
  )
  const [activo, setActivo] = useState(disponibles[0].clave)
  const reporte = disponibles.find((r) => r.clave === activo) ?? disponibles[0]

  return (
    <>
      <PageHeader titulo={TEXTOS_REPORTE.titulo} />
      <div className={estilos.pestanas}>
        <PestanasDeEstado
          pestanas={disponibles.map((r) => ({ valor: r.clave, texto: r.titulo }))}
          activa={reporte.clave}
          alElegir={setActivo}
          etiqueta={TEXTOS_REPORTE.etiquetaPestanas}
        />
      </div>
      <ReporteElegido key={reporte.clave} reporte={reporte} persona={sesion.nombreCompleto} />
    </>
  )
}
