import { useCallback, useState } from 'react'
import Button from '../components/ui/Button.jsx'
import Insignia from '../components/ui/Insignia.jsx'
import ModalConfirmacion from '../components/ui/ModalConfirmacion.jsx'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { NOMBRE_DE_ROL, OPCIONES_ROL } from '../constants/navegacion.js'
import { TEXTOS_USUARIO } from '../constants/textosEntrada.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useAvisos } from '../context/AvisosContext.jsx'
import { useAccionConfirmada } from '../hooks/useAccionConfirmada.js'
import { useListado } from '../hooks/useListado.js'
import { RESULTADO } from '../services/llamarApi.js'
import { cambiarEstadoUsuario, listarUsuarios } from '../services/recursosService.js'
import CeldaDePersona from './CeldaDePersona.jsx'
import ListadoPage from './ListadoPage.jsx'
import estilos from './Listados.module.css'

const OPCIONES_ESTADO = [
  { valor: 'true', etiqueta: TEXTOS_USUARIO.habilitado },
  { valor: 'false', etiqueta: TEXTOS_USUARIO.deshabilitado },
]

export default function UsuariosPage() {
  const { sesion } = useAuth()
  const { avisar } = useAvisos()
  const listado = useListado({ listar: listarUsuarios, claves: ['rol', 'habilitado'] })
  const [comprobando, setComprobando] = useState(false)

  const accion = useAccionConfirmada({
    ejecutar: ({ usuario }) => cambiarEstadoUsuario(usuario.id, !usuario.habilitado),
    alExito: (_datos, { usuario }) => {
      avisar(
        usuario.habilitado ? TEXTOS_USUARIO.usuarioDeshabilitado : TEXTOS_USUARIO.usuarioHabilitado,
      )
      listado.recargar()
    },
  })
  const { pedir } = accion

  // Antes de deshabilitar a un Administrador se cuenta cuántos hay habilitados: el último no se puede deshabilitar.
  const pedirCambio = useCallback(
    async (usuario) => {
      let ultimoAdministrador = false
      if (usuario.habilitado && usuario.rol === 'Administrador') {
        setComprobando(true)
        const resultado = await listarUsuarios({
          rol: 'Administrador',
          habilitado: true,
          tamano: 1,
        })
        setComprobando(false)
        ultimoAdministrador = resultado.tipo !== RESULTADO.exito || resultado.data.total <= 1
      }
      pedir({ usuario, ultimoAdministrador })
    },
    [pedir],
  )

  const columnas = [
    {
      clave: 'nombreCompleto',
      ordenable: 'nombre',
      titulo: TEXTOS_USUARIO.columnaNombre,
      render: (usuario) => <CeldaDePersona nombre={usuario.nombreCompleto} />,
    },
    {
      clave: 'correo',
      ordenable: 'correo',
      titulo: 'Correo',
      // Si la columna no alcanza, el correo se parte solo después de la arroba, no a mitad de palabra.
      render: (usuario) => {
        const [local, ...resto] = usuario.correo.split('@')
        return resto.length ? (
          <>
            {local}@<wbr />
            {resto.join('@')}
          </>
        ) : (
          usuario.correo
        )
      },
    },
    { clave: 'area', ordenable: 'area', titulo: TEXTOS_USUARIO.columnaArea },
    {
      clave: 'rol',
      ordenable: 'rol',
      titulo: 'Rol',
      render: (usuario) => NOMBRE_DE_ROL[usuario.rol] ?? usuario.rol,
    },
    {
      clave: 'habilitado',
      ordenable: 'estado',
      titulo: 'Estado',
      render: (usuario) =>
        usuario.habilitado ? (
          <Insignia tipo="activo">{TEXTOS_USUARIO.habilitado}</Insignia>
        ) : (
          <Insignia tipo="inactivo">{TEXTOS_USUARIO.deshabilitado}</Insignia>
        ),
    },
    {
      clave: 'acciones',
      titulo: TEXTOS_USUARIO.columnaAcciones,
      render: (usuario) => (
        <span className={estilos.acciones}>
          <Button
            variante="secundario"
            to={`/usuarios/${usuario.id}/editar`}
            aria-label={`${TEXTOS_USUARIO.editar} a ${usuario.nombreCompleto}`}
          >
            {TEXTOS_USUARIO.editar}
          </Button>
          {usuario.id === sesion.usuarioId ? (
            <span className={estilos.nota}>{TEXTOS_USUARIO.noPuedesDeshabilitarte}</span>
          ) : (
            <Button
              variante="secundario"
              deshabilitado={comprobando}
              onClick={() => pedirCambio(usuario)}
              aria-label={`${usuario.habilitado ? TEXTOS_USUARIO.deshabilitar : TEXTOS_USUARIO.habilitar} a ${usuario.nombreCompleto}`}
            >
              {usuario.habilitado ? TEXTOS_USUARIO.deshabilitar : TEXTOS_USUARIO.habilitar}
            </Button>
          )}
        </span>
      ),
    },
  ]

  const { objetivo } = accion
  const deshabilitando = objetivo?.usuario.habilitado
  const nombre = objetivo?.usuario.nombreCompleto ?? ''
  const bloqueado = deshabilitando && objetivo.ultimoAdministrador

  return (
    <ListadoPage
      titulo={TEXTOS.tituloUsuarios}
      resumen={(datos) =>
        TEXTOS_USUARIO.resumen(datos.total, datos.elementos.filter((u) => u.habilitado).length)
      }
      acciones={<Button to="/usuarios/nuevo">{TEXTOS.nuevoUsuario}</Button>}
      busqueda={{
        id: 'usuarios',
        etiqueta: TEXTOS.buscarUsuarios,
        ayuda: TEXTOS_USUARIO.ayudaBuscar,
        filtros: [
          {
            clave: 'rol',
            etiqueta: TEXTOS_USUARIO.filtroRol,
            opciones: OPCIONES_ROL,
            textoVacio: TEXTOS.todos,
          },
          {
            clave: 'habilitado',
            etiqueta: TEXTOS_USUARIO.filtroEstado,
            opciones: OPCIONES_ESTADO,
            textoVacio: TEXTOS.todos,
          },
        ],
      }}
      listado={listado}
      columnas={columnas}
      vacio={{
        conFiltros: TEXTOS.sinResultadosConFiltros,
        sinFiltros: TEXTOS.sinUsuarios,
        ilustracion: 'sinUsuarios',
        accion: <Button to="/usuarios/nuevo">{TEXTOS.nuevoUsuario}</Button>,
      }}
      extra={
        <ModalConfirmacion
          abierto={Boolean(objetivo)}
          titulo={
            deshabilitando
              ? TEXTOS_USUARIO.tituloDeshabilitar(nombre)
              : TEXTOS_USUARIO.tituloHabilitar(nombre)
          }
          resumen={
            deshabilitando
              ? TEXTOS_USUARIO.resumenDeshabilitar(nombre)
              : TEXTOS_USUARIO.resumenHabilitar(nombre)
          }
          error={bloqueado ? MENSAJES.ultimoAdministradorActivo : accion.alerta?.mensaje}
          confirmarDeshabilitado={bloqueado}
          textoConfirmar={deshabilitando ? TEXTOS_USUARIO.deshabilitar : TEXTOS_USUARIO.habilitar}
          variante={deshabilitando ? 'rechazo' : 'primario'}
          cargando={accion.ejecutando}
          onConfirmar={() => accion.confirmar()}
          onVolver={accion.cerrar}
        />
      }
    />
  )
}
