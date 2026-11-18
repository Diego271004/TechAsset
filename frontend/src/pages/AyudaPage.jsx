import {
  AyudaCodigoPatrimonial,
  LeyendaDeEstados,
  RecorridoPrestamo,
} from '../components/ayuda/Ayudas.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { TEXTOS } from '../constants/messages.js'
import estilos from './AyudaPage.module.css'

const SECCIONES = [
  { id: 'codigo', titulo: 'Dónde está el código patrimonial', Contenido: AyudaCodigoPatrimonial },
  { id: 'estados', titulo: 'Qué significa cada estado del equipo', Contenido: LeyendaDeEstados },
  { id: 'prestamo', titulo: 'Cómo avanza un préstamo', Contenido: RecorridoPrestamo },
]

/** Guía de referencia con las mismas ayudas ilustradas que aparecen junto a los campos de equipos y préstamos. */
export default function AyudaPage() {
  return (
    <>
      <PageHeader titulo={TEXTOS.tituloAyuda} subtitulo={TEXTOS.subtituloAyuda} />
      <div className={estilos.secciones}>
        {SECCIONES.map(({ id, titulo, Contenido }) => (
          <section key={id} className={estilos.seccion} aria-labelledby={`ayuda-${id}`}>
            <h2 id={`ayuda-${id}`}>{titulo}</h2>
            <Contenido />
          </section>
        ))}
      </div>
    </>
  )
}
