import { useCallback, useState } from 'react'
import { TEXTOS_PRESTAMO } from '../../constants/textosEntrada.js'
import { useCarga } from '../../hooks/useCarga.js'
import { useTextoConDemora } from '../../hooks/useTextoConDemora.js'
import { buscarColaboradores } from '../../services/recursosService.js'
import SelectInput from './SelectInput.jsx'
import TextInput from './TextInput.jsx'

const SIN_RESULTADOS = Object.freeze([])

/**
 * Elige al colaborador a cuyo nombre se registra un préstamo directo (solo el Responsable). Se busca por nombre o
 * correo y la lista muestra hasta 20 colaboradores habilitados; la persona elegida se conserva aunque cambie la búsqueda.
 */
export default function SelectorDeColaborador({
  id,
  nombre,
  valor,
  onChange,
  soloLectura,
  deshabilitado,
  ...resto
}) {
  const [busqueda, setBusqueda] = useState('')
  const [elegido, setElegido] = useState(null)
  const texto = useTextoConDemora(busqueda)

  const cargar = useCallback(() => buscarColaboradores(texto.trim()), [texto])
  const { datos, cargando } = useCarga(cargar, SIN_RESULTADOS)

  const opciones = datos.map((colaborador) => ({
    valor: colaborador.id,
    etiqueta: `${colaborador.nombreCompleto} · ${colaborador.area}`,
  }))
  if (elegido && !opciones.some((opcion) => opcion.valor === elegido.valor))
    opciones.unshift(elegido)

  const alElegir = (evento) => {
    setElegido(opciones.find((opcion) => opcion.valor === evento.target.value) ?? null)
    onChange(evento)
  }

  return (
    <>
      <TextInput
        id={`${id}-busqueda`}
        nombre={`${nombre}Busqueda`}
        etiqueta={TEXTOS_PRESTAMO.buscarColaborador}
        ayuda={TEXTOS_PRESTAMO.ayudaBuscarColaborador}
        valor={busqueda}
        onChange={(evento) => setBusqueda(evento.target.value)}
        onKeyDown={(evento) => evento.key === 'Enter' && evento.preventDefault()}
        soloLectura={soloLectura}
        autoComplete="off"
      />
      <SelectInput
        {...resto}
        id={id}
        nombre={nombre}
        etiqueta={TEXTOS_PRESTAMO.etiquetaColaborador}
        valor={valor}
        opciones={opciones}
        onChange={alElegir}
        deshabilitado={deshabilitado}
        ayuda={!cargando && opciones.length === 0 ? TEXTOS_PRESTAMO.sinColaboradores : undefined}
      />
    </>
  )
}
