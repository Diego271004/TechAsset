import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import EstadoVacio from '../components/ui/EstadoVacio.jsx'
import EtiquetaCodigo from '../components/ui/EtiquetaCodigo.jsx'
import InsigniaDeEstado from '../components/ui/InsigniaDeEstado.jsx'
import ModalConfirmacion from '../components/ui/ModalConfirmacion.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { CATEGORIAS } from '../constants/categorias.js'
import { TRANSICIONES_DE_EQUIPO } from '../constants/estados.js'
import { TEXTOS } from '../constants/messages.js'
import { ROLES } from '../constants/navegacion.js'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useAvisos } from '../context/AvisosContext.jsx'
import { useAccionConfirmada } from '../hooks/useAccionConfirmada.js'
import { useListado } from '../hooks/useListado.js'
import { cambiarEstadoEquipo, listarEquipos } from '../services/recursosService.js'
import ListadoPage from './ListadoPage.jsx'
import estilos from './Listados.module.css'

const OPCIONES_ESTADO = ['Disponible', 'Prestado', 'Mantenimiento', 'Baja'].map((valor) => ({
  valor,
  etiqueta: valor,
}))
const OPCIONES_CATEGORIA = CATEGORIAS.map(({ nombre }) => ({ valor: nombre, etiqueta: nombre }))

/** Inventario (RF-07). Todos lo consultan; el Administrador y el Responsable registran, editan y cambian el estado. */
export default function EquiposPage() {
  const { sesion } = useAuth()
  const { avisar } = useAvisos()
  const gestiona = sesion.rol !== ROLES.colaborador
  const listado = useListado({ listar: listarEquipos })
  const [nuevoEstado, setNuevoEstado] = useState('')

  const accion = useAccionConfirmada({
    ejecutar: ({ equipo }, estado) => cambiarEstadoEquipo(equipo.id, estado),
    alExito: () => {
      avisar(TEXTOS_EQUIPO.estadoCambiado)
      listado.recargar()
    },
  })
  const { objetivo } = accion
  const transiciones = TRANSICIONES_DE_EQUIPO[objetivo?.equipo.estado] ?? []

  const abrirCambio = (equipo) => {
    setNuevoEstado('')
    accion.pedir({ equipo })
  }

  const columnas = [
    {
      clave: 'codigoPatrimonial',
      titulo: TEXTOS_EQUIPO.columnaCodigo,
      render: (equipo) => <EtiquetaCodigo codigo={equipo.codigoPatrimonial} />,
    },
    { clave: 'nombre', titulo: TEXTOS_EQUIPO.columnaNombre },
    { clave: 'categoria', titulo: TEXTOS_EQUIPO.columnaCategoria },
    { clave: 'marca', titulo: TEXTOS_EQUIPO.columnaMarca },
    {
      clave: 'estado',
      titulo: TEXTOS_EQUIPO.columnaEstado,
      render: (equipo) => <InsigniaDeEstado estado={equipo.estado} />,
    },
    ...(gestiona
      ? [
          {
            clave: 'acciones',
            titulo: TEXTOS_EQUIPO.columnaAcciones,
            render: (equipo) => (
              <span className={estilos.acciones}>
                <Button
                  variante="secundario"
                  to={`/equipos/${equipo.id}/editar`}
                  aria-label={`${TEXTOS_EQUIPO.editar} ${equipo.codigoPatrimonial}`}
                >
                  {TEXTOS_EQUIPO.editar}
                </Button>
                <Button
                  variante="secundario"
                  onClick={() => abrirCambio(equipo)}
                  aria-label={`${TEXTOS_EQUIPO.cambiarEstado} de ${equipo.codigoPatrimonial}`}
                >
                  {TEXTOS_EQUIPO.cambiarEstado}
                </Button>
              </span>
            ),
          },
        ]
      : []),
  ]

  const controles = (
    <div className={estilos.barraSuperior}>
      <div className={estilos.barraBusqueda}>
        <TextInput
          id="buscar-equipo"
          nombre="buscarEquipo"
          etiqueta={TEXTOS_EQUIPO.buscar}
          valor={listado.texto}
          onChange={(evento) => listado.buscar(evento.target.value)}
          ayuda={TEXTOS_EQUIPO.ayudaBuscar}
          autoComplete="off"
        />
      </div>
      <div className={estilos.filtro}>
        <SelectInput
          id="filtro-estado-equipo"
          nombre="estado"
          etiqueta={TEXTOS_EQUIPO.filtroEstado}
          valor={listado.filtros.estado ?? ''}
          opciones={OPCIONES_ESTADO}
          textoVacio={TEXTOS_EQUIPO.todosLosEstados}
          onChange={(evento) => listado.filtrar('estado', evento.target.value)}
        />
      </div>
      <div className={estilos.filtro}>
        <SelectInput
          id="filtro-categoria"
          nombre="categoria"
          etiqueta={TEXTOS_EQUIPO.filtroCategoria}
          valor={listado.filtros.categoria ?? ''}
          opciones={OPCIONES_CATEGORIA}
          textoVacio={TEXTOS_EQUIPO.todasLasCategorias}
          onChange={(evento) => listado.filtrar('categoria', evento.target.value)}
        />
      </div>
    </div>
  )

  const vacio = listado.hayFiltros ? (
    <EstadoVacio mensaje={TEXTOS_EQUIPO.sinCoincidencias}>
      <Button variante="secundario" onClick={listado.limpiar}>
        {TEXTOS.limpiarFiltros}
      </Button>
    </EstadoVacio>
  ) : (
    <EstadoVacio mensaje={gestiona ? TEXTOS_EQUIPO.sinEquipos : TEXTOS.noHayDatos}>
      {gestiona && <Button to="/equipos/nuevo">{TEXTOS_EQUIPO.nuevo}</Button>}
    </EstadoVacio>
  )

  const equipo = objetivo?.equipo
  const sinCambios = transiciones.length === 0
  const aBaja = nuevoEstado === 'Baja'

  return (
    <ListadoPage
      titulo={TEXTOS_EQUIPO.titulo}
      resumen={(datos) => TEXTOS_EQUIPO.resumen(datos.total)}
      acciones={gestiona ? <Button to="/equipos/nuevo">{TEXTOS_EQUIPO.nuevo}</Button> : null}
      controles={controles}
      listado={listado}
      columnas={columnas}
      vacio={vacio}
      extra={
        <ModalConfirmacion
          abierto={Boolean(objetivo)}
          titulo={equipo ? TEXTOS_EQUIPO.tituloCambiarEstado(equipo.codigoPatrimonial) : ''}
          resumen={
            sinCambios
              ? [TEXTOS_EQUIPO.sinTransiciones[equipo?.estado] ?? '']
              : nuevoEstado
                ? TEXTOS_EQUIPO.resumenCambio(equipo.codigoPatrimonial, equipo.estado, nuevoEstado)
                : []
          }
          advertencia={aBaja ? TEXTOS_EQUIPO.advertenciaBaja : undefined}
          error={accion.alerta?.mensaje}
          confirmarDeshabilitado={sinCambios || !nuevoEstado}
          textoConfirmar={TEXTOS_EQUIPO.confirmarCambio}
          variante={aBaja ? 'rechazo' : 'primario'}
          cargando={accion.ejecutando}
          onConfirmar={() => accion.confirmar(nuevoEstado)}
          onVolver={accion.cerrar}
        >
          {!sinCambios && (
            <SelectInput
              id="nuevo-estado"
              nombre="nuevoEstado"
              etiqueta={TEXTOS_EQUIPO.etiquetaNuevoEstado}
              valor={nuevoEstado}
              opciones={transiciones.map((valor) => ({ valor, etiqueta: valor }))}
              onChange={(evento) => setNuevoEstado(evento.target.value)}
              deshabilitado={accion.ejecutando}
            />
          )}
        </ModalConfirmacion>
      }
    />
  )
}
