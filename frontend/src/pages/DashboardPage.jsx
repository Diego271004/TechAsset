import { useCallback } from 'react'
import EstanteDeInicio from '../components/EstanteDeInicio/EstanteDeInicio.jsx'
import GrupoDeIndicadores from '../components/GrupoDeIndicadores/GrupoDeIndicadores.jsx'
import BarrasHorizontales from '../components/ui/BarrasHorizontales.jsx'
import AvisoDeError from '../components/AvisoDeError/AvisoDeError.jsx'
import EsqueletoDeInicio from '../components/ui/EsqueletoDeInicio.jsx'
import EtiquetaCodigo from '../components/ui/EtiquetaCodigo.jsx'
import InsigniaDeEstado from '../components/ui/InsigniaDeEstado.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { TEXTOS } from '../constants/messages.js'
import { ROLES } from '../constants/navegacion.js'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { TEXTOS_DASHBOARD } from '../constants/textosSalida.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCarga } from '../hooks/useCarga.js'
import { useIndicadores } from '../hooks/useIndicadores.js'
import { listarPrestamos } from '../services/recursosService.js'
import { saludoContextual } from '../utils/saludo.js'
import estilos from './DashboardPage.module.css'

/** Mientras carga, el esqueleto; si falla, el error con «Reintentar»; si ya hay datos, null (se dibuja el contenido). */
function estadoDeCarga({ cargando, error, datos, recargar }) {
  if (cargando) return <EsqueletoDeInicio texto={TEXTOS.cargando} />
  if (error || !datos) {
    return <AvisoDeError mensaje={error ?? TEXTOS_DASHBOARD.errorCarga} alReintentar={recargar} />
  }
  return null
}

const ESTADOS = ['Disponible', 'Prestado', 'Mantenimiento', 'Baja']

/** Los seis indicadores del caso (RF-13), cada uno con su número y su etiqueta en texto, y un enlace a la lista que lo explica. */
function indicadoresDeGestion({ indicadores }) {
  return [
    {
      clave: 'total',
      valor: indicadores.totalEquipos,
      descripcion: TEXTOS_DASHBOARD.totalEquipos,
      icono: 'equipos',
      href: '/equipos',
    },
    {
      clave: 'disponibles',
      valor: indicadores.equiposDisponibles,
      descripcion: TEXTOS_DASHBOARD.disponibles,
      icono: 'marca',
      tono: 'exito',
      href: '/equipos?estado=Disponible',
    },
    {
      clave: 'prestados',
      valor: indicadores.equiposPrestados,
      descripcion: TEXTOS_DASHBOARD.prestados,
      icono: 'prestamos',
      tono: 'info',
      href: '/equipos?estado=Prestado',
    },
    {
      clave: 'mantenimiento',
      valor: indicadores.equiposEnMantenimiento,
      descripcion: TEXTOS_DASHBOARD.mantenimiento,
      icono: 'aviso',
      tono: 'aviso',
      href: '/equipos?estado=Mantenimiento',
    },
    {
      clave: 'prestamos',
      valor: indicadores.totalPrestamos,
      descripcion: TEXTOS_DASHBOARD.totalPrestamos,
      detalle: TEXTOS_DASHBOARD.detalleTotalPrestamos,
      icono: 'historial',
    },
    {
      clave: 'area',
      valor: indicadores.areaMayorUso ?? TEXTOS_DASHBOARD.sinArea,
      descripcion: TEXTOS_DASHBOARD.areaMayorUso,
      detalle: indicadores.areaMayorUso
        ? TEXTOS_DASHBOARD.detalleAreaMayorUso(indicadores.prestamosAreaMayorUso)
        : undefined,
      icono: 'usuarios',
    },
  ]
}

function DashboardDeGestion() {
  const { datos, cargando, error, recargar } = useIndicadores()

  const pendiente = estadoDeCarga({ cargando, error, datos, recargar })
  if (pendiente) return pendiente

  const totalPorEstado = (estado) =>
    datos.estados.find((fila) => fila.estado === estado)?.total ?? 0
  const filasEstado = ESTADOS.map((estado) => ({
    clave: estado,
    etiqueta: <InsigniaDeEstado estado={estado} />,
    estado,
    valor: totalPorEstado(estado),
  }))
  const filasUtilizados = datos.utilizados.map((equipo) => ({
    clave: equipo.equipoId,
    etiqueta: (
      <span className={estilos.equipo}>
        <EtiquetaCodigo codigo={equipo.codigoPatrimonial} />
        {equipo.nombre}
      </span>
    ),
    codigoPatrimonial: equipo.codigoPatrimonial,
    nombre: equipo.nombre,
    categoria: equipo.categoria,
    valor: equipo.totalPrestamos,
  }))
  const filasAreas = datos.areas.map((area) => ({
    clave: area.area,
    etiqueta: area.area,
    area: area.area,
    valor: area.totalPrestamos,
  }))

  return (
    <>
      <EstanteDeInicio />
      <GrupoDeIndicadores
        indicadores={indicadoresDeGestion(datos)}
        etiqueta={TEXTOS_DASHBOARD.etiquetaIndicadores}
        columnas={3}
      />
      <div className={estilos.graficos}>
        <div className={estilos.porEstado}>
          <BarrasHorizontales
            titulo={TEXTOS_DASHBOARD.tituloEstado}
            unidad="equipos"
            filas={filasEstado}
            columnasDeTabla={[
              { clave: 'estado', titulo: TEXTOS_DASHBOARD.columnaEstado },
              { clave: 'valor', titulo: TEXTOS_DASHBOARD.columnaEquipos, alineacion: 'derecha' },
            ]}
          />
        </div>
        <div className={estilos.masUtilizados}>
          <BarrasHorizontales
            titulo={TEXTOS_DASHBOARD.tituloMasUtilizados}
            nota={TEXTOS_DASHBOARD.notaS20}
            unidad="préstamos"
            filas={filasUtilizados}
            columnasDeTabla={[
              { clave: 'codigoPatrimonial', titulo: TEXTOS_DASHBOARD.columnaEquipo },
              { clave: 'nombre', titulo: 'Nombre' },
              { clave: 'categoria', titulo: TEXTOS_DASHBOARD.columnaCategoria },
              { clave: 'valor', titulo: TEXTOS_DASHBOARD.columnaPrestamos, alineacion: 'derecha' },
            ]}
          />
        </div>
        <div className={estilos.porArea}>
          <BarrasHorizontales
            titulo={TEXTOS_DASHBOARD.tituloPorArea}
            nota={TEXTOS_DASHBOARD.notaS20}
            unidad="préstamos"
            filas={filasAreas}
            columnasDeTabla={[
              { clave: 'area', titulo: TEXTOS_DASHBOARD.columnaArea },
              { clave: 'valor', titulo: TEXTOS_DASHBOARD.columnaPrestamos, alineacion: 'derecha' },
            ]}
          />
        </div>
      </div>
    </>
  )
}

/** Lo que ve el Colaborador: cuántos préstamos suyos hay activos y pendientes, con enlace a la lista. */
function InicioDelColaborador() {
  const cargar = useCallback(async () => {
    const [activos, pendientes] = await Promise.all([
      listarPrestamos({ estado: 'Activo', tamano: 1 }),
      listarPrestamos({ estado: 'Pendiente', tamano: 1 }),
    ])
    return activos?.data && pendientes?.data
      ? {
          tipo: activos.tipo,
          data: { activos: activos.data.total, pendientes: pendientes.data.total },
        }
      : (activos ?? pendientes)
  }, [])
  const { datos, cargando, error, recargar } = useCarga(cargar, null)

  const pendiente = estadoDeCarga({ cargando, error, datos, recargar })
  if (pendiente) return pendiente
  return (
    <GrupoDeIndicadores
      etiqueta={TEXTOS_PRESTAMO.tituloMios}
      columnas={2}
      indicadores={[
        {
          clave: 'activos',
          valor: datos.activos,
          descripcion: TEXTOS_PRESTAMO.misActivos,
          icono: 'prestamos',
          tono: 'info',
          href: '/prestamos?estado=Activo',
        },
        {
          clave: 'pendientes',
          valor: datos.pendientes,
          descripcion: TEXTOS_PRESTAMO.misPendientes,
          icono: 'reloj',
          tono: 'aviso',
          href: '/prestamos?estado=Pendiente',
        },
      ]}
    />
  )
}

/** Inicio: los indicadores y gráficos de gestión (Administrador y Responsable) o el resumen propio (Colaborador). */
export default function DashboardPage({ ahora = new Date() }) {
  const { sesion } = useAuth()

  return (
    <>
      <PageHeader
        titulo={TEXTOS.tituloDashboard}
        subtitulo={saludoContextual(sesion?.nombreCompleto, ahora)}
      />
      {sesion.rol === ROLES.colaborador ? <InicioDelColaborador /> : <DashboardDeGestion />}
    </>
  )
}
