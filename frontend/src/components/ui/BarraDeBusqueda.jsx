import SelectInput from './SelectInput.jsx'
import TextInput from './TextInput.jsx'
import estilos from './BarraDeBusqueda.module.css'

/**
 * La barra de búsqueda y filtros de los listados (usuarios, equipos): un campo de texto y una lista por filtro, todo
 * conectado a `listado` (lo que devuelve useListado). `filtros`: [{ clave, etiqueta, opciones, textoVacio }].
 */
export default function BarraDeBusqueda({ id, etiqueta, ayuda, listado, filtros = [] }) {
  return (
    <div className={estilos.barra}>
      <div className={estilos.busqueda}>
        <TextInput
          id={`buscar-${id}`}
          nombre={`buscar-${id}`}
          etiqueta={etiqueta}
          valor={listado.texto}
          onChange={(evento) => listado.buscar(evento.target.value)}
          ayuda={ayuda}
          autoComplete="off"
        />
      </div>
      {filtros.map(({ clave, etiqueta: etiquetaFiltro, opciones, textoVacio }) => (
        <div key={clave} className={estilos.filtro}>
          <SelectInput
            id={`filtro-${id}-${clave}`}
            nombre={clave}
            etiqueta={etiquetaFiltro}
            valor={listado.filtros[clave] ?? ''}
            opciones={opciones}
            textoVacio={textoVacio}
            onChange={(evento) => listado.filtrar(clave, evento.target.value)}
          />
        </div>
      ))}
    </div>
  )
}
