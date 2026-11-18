import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import EtiquetaCodigo from '../components/ui/EtiquetaCodigo.jsx'
import InsigniaDeEstado from '../components/ui/InsigniaDeEstado.jsx'
import ModalConfirmacion from '../components/ui/ModalConfirmacion.jsx'
import PestanasDeEstado from '../components/ui/PestanasDeEstado.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { TEXTOS } from '../constants/messages.js'
import { ROLES } from '../constants/navegacion.js'
import { TEXTOS_PRESTAMO } from '../constants/textosEntrada.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useAvisos } from '../context/AvisosContext.jsx'
import { useAccionConfirmada } from '../hooks/useAccionConfirmada.js'
import { useListado } from '../hooks/useListado.js'
import { aprobarPrestamo, listarPrestamos, rechazarPrestamo } from '../services/recursosService.js'
import { isoAFecha } from '../utils/fechas.js'
import { validarRechazo } from '../utils/validators.js'
import CeldaDePersona from './CeldaDePersona.jsx'
import ListadoPage from './ListadoPage.jsx'
import estilos from './Listados.module.css'

const PESTANAS = [
  { valor: 'Pendiente', texto: TEXTOS_PRESTAMO.pestanaPendientes },
  { valor: 'Activo', texto: TEXTOS_PRESTAMO.pestanaActivos },
  { valor: '', texto: TEXTOS_PRESTAMO.pestanaHistorial },
]

/**
 * Préstamos. El Colaborador ve y sigue los suyos; el Responsable decide los pendientes (aprobar o rechazar) y registra las
 * devoluciones de los activos; el Administrador consulta. Los filtros y la paginación los resuelve el servidor.
 */
export default function PrestamosPage() {
  const { sesion } = useAuth()
  const { avisar } = useAvisos()
  const esColaborador = sesion.rol === ROLES.colaborador
  const decide = sesion.rol === ROLES.responsable
  const listado = useListado({
    listar: listarPrestamos,
    claves: ['estado', 'desde', 'hasta'],
    filtrosIniciales: esColaborador ? {} : { estado: 'Pendiente' },
  })
  const [motivo, setMotivo] = useState('')
  const [errorMotivo, setErrorMotivo] = useState(null)

  const alExito = (mensaje) => () => {
    avisar(mensaje)
    listado.recargar()
  }
  const aprobacion = useAccionConfirmada({
    ejecutar: ({ prestamo }) => aprobarPrestamo(prestamo.id),
    alExito: alExito(TEXTOS_PRESTAMO.prestamoAprobado),
  })
  const rechazo = useAccionConfirmada({
    ejecutar: ({ prestamo }, texto) => rechazarPrestamo(prestamo.id, texto),
    alExito: alExito(TEXTOS_PRESTAMO.prestamoRechazado),
  })

  const confirmarRechazo = () => {
    const error = validarRechazo({ motivo }).motivo
    setErrorMotivo(error)
    if (!error) rechazo.confirmar(motivo.trim())
  }

  const columnas = [
    {
      clave: 'equipo',
      ordenable: 'equipo',
      titulo: TEXTOS_PRESTAMO.columnaEquipo,
      render: (p) => (
        <span className={estilos.equipo}>
          <EtiquetaCodigo codigo={p.codigoPatrimonial} />
          {p.equipoNombre}
        </span>
      ),
    },
    ...(esColaborador
      ? []
      : [
          {
            clave: 'persona',
            ordenable: 'persona',
            titulo: TEXTOS_PRESTAMO.columnaPersona,
            render: (p) => (
              <span className={estilos.equipo}>
                <CeldaDePersona nombre={p.usuarioNombre} />
                <span className={estilos.nota}>{p.usuarioArea}</span>
              </span>
            ),
          },
        ]),
    {
      clave: 'fechas',
      ordenable: 'fechaPrestamo',
      titulo: TEXTOS_PRESTAMO.columnaFechas,
      render: (p) => (
        <span className={estilos.equipo}>
          {`${isoAFecha(p.fechaPrestamo)} → ${isoAFecha(p.fechaDevolucion)}`}
          {p.fechaDevolucionReal && (
            <span
              className={estilos.nota}
            >{`Devuelto el ${isoAFecha(p.fechaDevolucionReal)}`}</span>
          )}
        </span>
      ),
    },
    {
      clave: 'estado',
      ordenable: 'estado',
      titulo: TEXTOS_PRESTAMO.columnaEstado,
      render: (p) => (
        <span className={estilos.acciones}>
          <InsigniaDeEstado estado={p.estado} />
          {p.vencido && <span className={estilos.vencido}>{TEXTOS_PRESTAMO.vencido}</span>}
        </span>
      ),
    },
    ...(decide
      ? [
          {
            clave: 'acciones',
            titulo: TEXTOS_PRESTAMO.columnaAcciones,
            render: (p) => (
              <span className={estilos.acciones}>
                {p.estado === 'Pendiente' && (
                  <>
                    <Button
                      onClick={() => aprobacion.pedir({ prestamo: p })}
                      aria-label={`${TEXTOS_PRESTAMO.aprobar} ${p.codigoPatrimonial} de ${p.usuarioNombre}`}
                    >
                      {TEXTOS_PRESTAMO.aprobar}
                    </Button>
                    <Button
                      variante="secundario"
                      onClick={() => {
                        setMotivo('')
                        setErrorMotivo(null)
                        rechazo.pedir({ prestamo: p })
                      }}
                      aria-label={`${TEXTOS_PRESTAMO.rechazar} ${p.codigoPatrimonial} de ${p.usuarioNombre}`}
                    >
                      {TEXTOS_PRESTAMO.rechazar}
                    </Button>
                  </>
                )}
                {p.estado === 'Activo' && (
                  <Button
                    to={`/prestamos/${p.id}/devolver`}
                    aria-label={`${TEXTOS_PRESTAMO.devolver} de ${p.codigoPatrimonial}`}
                  >
                    {TEXTOS_PRESTAMO.devolver}
                  </Button>
                )}
              </span>
            ),
          },
        ]
      : []),
  ]

  const nuevo = esColaborador ? TEXTOS_PRESTAMO.solicitar : TEXTOS_PRESTAMO.registrarDirecto
  const acciones =
    sesion.rol === ROLES.administrador ? null : <Button to="/prestamos/nuevo">{nuevo}</Button>

  const pestanas = esColaborador ? null : (
    <PestanasDeEstado
      pestanas={PESTANAS}
      activa={listado.filtros.estado ?? ''}
      alElegir={(valor) => listado.filtrar('estado', valor)}
      etiqueta={TEXTOS_PRESTAMO.titulo}
    />
  )

  const vacio = {
    conFiltros: TEXTOS.sinResultadosConFiltros,
    sinFiltros: esColaborador
      ? TEXTOS_PRESTAMO.sinPrestamosColaborador
      : TEXTOS_PRESTAMO.sinPrestamos,
    ilustracion: 'sinPrestamos',
    accion: acciones && esColaborador ? <Button to="/prestamos/nuevo">{nuevo}</Button> : null,
  }

  const equipoDe = (prestamo) => prestamo?.codigoPatrimonial ?? ''
  const personaDe = (prestamo) => prestamo?.usuarioNombre ?? ''

  return (
    <ListadoPage
      titulo={esColaborador ? TEXTOS_PRESTAMO.tituloMios : TEXTOS_PRESTAMO.titulo}
      acciones={acciones}
      pestanas={pestanas}
      busqueda={{
        id: 'prestamos',
        etiqueta: TEXTOS_PRESTAMO.buscar,
        ayuda: TEXTOS_PRESTAMO.ayudaBuscar,
        filtros: [
          { clave: 'desde', etiqueta: TEXTOS_PRESTAMO.filtroDesde, tipo: 'fecha' },
          { clave: 'hasta', etiqueta: TEXTOS_PRESTAMO.filtroHasta, tipo: 'fecha' },
        ],
      }}
      listado={listado}
      columnas={columnas}
      vacio={vacio}
      extra={
        <>
          <ModalConfirmacion
            abierto={Boolean(aprobacion.objetivo)}
            titulo={TEXTOS_PRESTAMO.tituloAprobar(
              equipoDe(aprobacion.objetivo?.prestamo),
              personaDe(aprobacion.objetivo?.prestamo),
            )}
            resumen={TEXTOS_PRESTAMO.resumenAprobar}
            error={aprobacion.alerta?.mensaje}
            textoConfirmar={TEXTOS_PRESTAMO.confirmarAprobar}
            cargando={aprobacion.ejecutando}
            onConfirmar={() => aprobacion.confirmar()}
            onVolver={aprobacion.cerrar}
          />
          <ModalConfirmacion
            abierto={Boolean(rechazo.objetivo)}
            titulo={TEXTOS_PRESTAMO.tituloRechazar(
              equipoDe(rechazo.objetivo?.prestamo),
              personaDe(rechazo.objetivo?.prestamo),
            )}
            resumen={TEXTOS_PRESTAMO.resumenRechazar}
            error={rechazo.alerta?.mensaje}
            textoConfirmar={TEXTOS_PRESTAMO.confirmarRechazar}
            variante="rechazo"
            cargando={rechazo.ejecutando}
            onConfirmar={confirmarRechazo}
            onVolver={rechazo.cerrar}
          >
            <TextInput
              id="motivo-rechazo"
              nombre="motivo"
              etiqueta={TEXTOS_PRESTAMO.etiquetaMotivo}
              ayuda={TEXTOS_PRESTAMO.ayudaMotivo}
              valor={motivo}
              error={errorMotivo}
              onChange={(evento) => setMotivo(evento.target.value)}
              multilinea
              filas={3}
              soloLectura={rechazo.ejecutando}
            />
          </ModalConfirmacion>
        </>
      }
    />
  )
}
