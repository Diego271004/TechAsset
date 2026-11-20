import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import Button from '../ui/Button.jsx'
import EtiquetaCodigo from '../ui/EtiquetaCodigo.jsx'
import IconoCategoria from '../ui/IconoCategoria.jsx'
import IconoEstado from '../ui/IconoEstado.jsx'
import { CATEGORIAS } from '../../constants/categorias.js'
import { ICONO_DE_SITUACION, TEXTO_DE_SITUACION } from '../../constants/estanteria.js'
import { TEXTOS_INICIO, VENCIDOS_VISIBLES } from '../../constants/textosInicio.js'
import { useCarga } from '../../hooks/useCarga.js'
import { RESULTADO } from '../../services/llamarApi.js'
import { listarEquipos, listarPrestamos } from '../../services/recursosService.js'
import { isoAFecha } from '../../utils/fechas.js'
import estilos from './EstanteDeInicio.module.css'

const SIN_DATOS = null
const TAMANO_MAXIMO = 100

const SITUACION_DE_ESTADO = Object.freeze({
  Disponible: 'disponible',
  Prestado: 'prestado',
  Mantenimiento: 'mantenimiento',
  Baja: 'baja',
})

/** El estado del equipo, con «vencido» cuando tiene un préstamo activo cuya fecha prevista ya pasó. */
export function situacionDelEquipo(equipo, codigosVencidos) {
  if (equipo.estado === 'Prestado' && codigosVencidos.has(equipo.codigoPatrimonial))
    return 'vencido'
  return SITUACION_DE_ESTADO[equipo.estado] ?? 'baja'
}

/**
 * Inicio de gestión: a la izquierda lo que pide atención (préstamos vencidos, con enlace a la lista) y a la derecha el estado de
 * todo el inventario como un estante: un recuadro por equipo, cada uno un enlace a ese equipo. Si la carga falla no se rompe
 * Inicio: los indicadores y gráficos de abajo siguen siendo la fuente de las cifras (RF-13).
 */
export default function EstanteDeInicio() {
  const cargar = useCallback(async () => {
    const [equipos, activos] = await Promise.all([
      listarEquipos({ pagina: 1, tamano: TAMANO_MAXIMO }),
      listarPrestamos({ estado: 'Activo', tamano: TAMANO_MAXIMO }),
    ])
    if (!equipos || !activos) return null
    if (equipos.tipo !== RESULTADO.exito) return equipos
    if (activos.tipo !== RESULTADO.exito) return activos
    return {
      tipo: RESULTADO.exito,
      data: {
        equipos: equipos.data.elementos,
        vencidos: activos.data.elementos.filter((prestamo) => prestamo.vencido),
      },
    }
  }, [])
  const { datos, cargando, error } = useCarga(cargar, SIN_DATOS)

  if (cargando) {
    return (
      <p className={estilos.estado} role="status">
        {TEXTOS_INICIO.cargando}
      </p>
    )
  }
  if (error || !datos) return <p className={estilos.estado}>{TEXTOS_INICIO.errorEstante}</p>

  const codigosVencidos = new Set(datos.vencidos.map((p) => p.codigoPatrimonial))
  const visibles = datos.vencidos.slice(0, VENCIDOS_VISIBLES)
  const restantes = datos.vencidos.length - visibles.length

  return (
    <div className={estilos.bloque}>
      <section className={estilos.atencion} aria-labelledby="t-atencion">
        <h2 id="t-atencion">{TEXTOS_INICIO.atencion}</h2>
        {datos.vencidos.length === 0 ? (
          <>
            <p className={estilos.cifraTranquila}>{TEXTOS_INICIO.sinVencidos}</p>
            <p className={estilos.nota}>{TEXTOS_INICIO.sinVencidosDetalle}</p>
          </>
        ) : (
          <>
            <p className={estilos.cifra}>{TEXTOS_INICIO.vencidos(datos.vencidos.length)}</p>
            <ul className={estilos.vencidos}>
              {visibles.map((prestamo) => (
                <li key={prestamo.id}>
                  <EtiquetaCodigo codigo={prestamo.codigoPatrimonial} />
                  <span>
                    <b>{prestamo.equipoNombre}</b>
                    <span className={estilos.nota}>
                      {TEXTOS_INICIO.conPersona(prestamo.usuarioNombre)}.{' '}
                      {TEXTOS_INICIO.debiaVolver(isoAFecha(prestamo.fechaDevolucion))}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            {restantes > 0 && (
              <p className={estilos.nota}>{TEXTOS_INICIO.masVencidos(restantes)}</p>
            )}
          </>
        )}
        <Button to="/prestamos?estado=Activo" variante="secundario">
          {TEXTOS_INICIO.verActivos}
        </Button>
      </section>

      <section className={estilos.estante} aria-labelledby="t-estante">
        <h2 id="t-estante">{TEXTOS_INICIO.estante}</h2>
        <p className={estilos.nota}>{TEXTOS_INICIO.estanteDescripcion}</p>
        <ul className={estilos.rejilla}>
          {datos.equipos.map((equipo) => {
            const situacion = situacionDelEquipo(equipo, codigosVencidos)
            const categoria = CATEGORIAS.find((c) => c.nombre === equipo.categoria)?.id
            return (
              <li key={equipo.id}>
                <Link
                  to={`/equipos?texto=${encodeURIComponent(equipo.codigoPatrimonial)}`}
                  className={estilos.celda}
                  data-situacion={situacion}
                >
                  <span className={estilos.codigo}>{equipo.codigoPatrimonial}</span>
                  {categoria && <IconoCategoria categoria={categoria} tamano={30} />}
                  <span className={estilos.situacion}>
                    <IconoEstado estado={ICONO_DE_SITUACION[situacion]} tamano={14} />
                    {TEXTO_DE_SITUACION[situacion]}
                  </span>
                  <span className="solo-lector">{equipo.nombre}</span>
                  <span className={estilos.detalle} aria-hidden="true">
                    <b>{equipo.nombre}</b>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
