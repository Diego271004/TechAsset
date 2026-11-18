import { useParams } from 'react-router-dom'
import { AyudaCodigoPatrimonial } from '../components/ayuda/Ayudas.jsx'
import PaginaDeFormulario from '../components/FormularioTarjeta/PaginaDeFormulario.jsx'
import InsigniaDeEstado from '../components/ui/InsigniaDeEstado.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import { CATEGORIAS } from '../constants/categorias.js'
import { TEXTOS_EQUIPO } from '../constants/textosEntrada.js'
import { useEquipoForm } from '../hooks/useEquipoForm.js'
import estilos from './EquipoFormPage.module.css'

const OPCIONES_CATEGORIA = CATEGORIAS.map(({ nombre }) => ({ valor: nombre, etiqueta: nombre }))

/** Registrar un equipo (/equipos/nuevo) o editarlo (/equipos/:id/editar). Administrador y Responsable. */
export default function EquipoFormPage() {
  const { id } = useParams()
  const form = useEquipoForm(id)
  const { editando, carga } = form

  return (
    <PaginaDeFormulario
      form={form}
      carga={editando ? carga : null}
      titulo={editando ? TEXTOS_EQUIPO.tituloEditar : TEXTOS_EQUIPO.tituloRegistrar}
      textoGuardar={editando ? TEXTOS_EQUIPO.guardarCambios : TEXTOS_EQUIPO.registrar}
    >
      {editando ? (
        <TextInput
          id="codigoPatrimonial"
          nombre="codigoPatrimonial"
          etiqueta={TEXTOS_EQUIPO.etiquetaCodigo}
          valor={carga.entidad?.codigoPatrimonial ?? ''}
          ayuda={TEXTOS_EQUIPO.codigoNoSeCambia}
          onChange={() => {}}
          soloLectura
        />
      ) : (
        <>
          <TextInput
            {...form.campoDeTexto('codigoPatrimonial')}
            etiqueta={TEXTOS_EQUIPO.etiquetaCodigo}
            ayuda={TEXTOS_EQUIPO.ayudaCodigo}
            autoComplete="off"
            spellCheck={false}
          />
          <div className={estilos.ayudaIlustrada}>
            <AyudaCodigoPatrimonial />
          </div>
        </>
      )}
      <TextInput
        {...form.campoDeTexto('nombre')}
        etiqueta={TEXTOS_EQUIPO.etiquetaNombre}
        ayuda={TEXTOS_EQUIPO.ayudaNombre}
        autoComplete="off"
      />
      <SelectInput
        {...form.campoDeLista('categoria')}
        etiqueta={TEXTOS_EQUIPO.etiquetaCategoria}
        opciones={OPCIONES_CATEGORIA}
      />
      <TextInput
        {...form.campoDeTexto('marca')}
        etiqueta={TEXTOS_EQUIPO.etiquetaMarca}
        ayuda={TEXTOS_EQUIPO.ayudaMarca}
        autoComplete="off"
      />
      {!editando && (
        <div className={estilos.estadoInicial}>
          <span className={estilos.etiquetaEstado}>{TEXTOS_EQUIPO.etiquetaEstadoInicial}</span>
          <InsigniaDeEstado estado="Disponible" />
          <p className={estilos.ayudaEstado}>{TEXTOS_EQUIPO.ayudaEstadoInicial}</p>
        </div>
      )}
    </PaginaDeFormulario>
  )
}
