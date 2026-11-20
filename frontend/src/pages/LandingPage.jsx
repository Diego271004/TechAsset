import EstanteriaViva from '../components/EstanteriaViva/EstanteriaViva.jsx'
import PorDentro from '../components/PorDentro/PorDentro.jsx'
import Button from '../components/ui/Button.jsx'
import DemoCicloEquipo from '../components/ui/DemoCicloEquipo.jsx'
import EtiquetaEquipo from '../components/ui/EtiquetaEquipo.jsx'
import IconoEstado from '../components/ui/IconoEstado.jsx'
import IndiceDeCategorias from '../components/ui/IndiceDeCategorias.jsx'
import InterruptorDeTema from '../components/ui/InterruptorDeTema.jsx'
import Marca from '../components/ui/Marca.jsx'
import MarcaAnimada from '../components/ui/MarcaAnimada.jsx'
import TamanoDeLetra from '../components/ui/TamanoDeLetra.jsx'
import { LANDING } from '../constants/landing.js'
import { useConsulta } from '../hooks/useConsulta.js'
import { useEstanteriaViva } from '../hooks/useEstanteriaViva.js'
import { useEtapaActiva } from '../hooks/useEtapaActiva.js'
import estilos from './LandingPage.module.css'

const { portada, equipoDeEjemplo, indice, recorrido, dentro, reglas, cierre } = LANDING

/**
 * Landing pública. La portada es un estante vivo con equipos reales del inventario de prueba; la historia es el ciclo real
 * de un equipo (su pasaporte); después se ve el sistema por dentro. Todo lo animado es un adorno: las etapas, las reglas y
 * el estante se leen completos con o sin movimiento, y el movimiento se puede pausar.
 */
export default function LandingPage({ ahora = new Date() }) {
  const { activa, registrar, observable } = useEtapaActiva(recorrido.etapas.length)
  const esMovil = useConsulta('(max-width: 860px)')
  const estante = useEstanteriaViva()
  const etapa = recorrido.etapas[activa]
  const ultima = recorrido.etapas.length - 1

  return (
    <div className={estilos.pagina}>
      <a className={estilos.saltar} href="#contenido">
        {LANDING.saltar}
      </a>
      <header className={estilos.cabecera}>
        <span className={estilos.marca}>
          <Marca variante="horizontal" tamano={150} />
        </span>
        <div className={estilos.acciones}>
          <TamanoDeLetra horizontal />
          <InterruptorDeTema />
          <Button to="/login">{LANDING.iniciarSesion}</Button>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className={estilos.principal}>
        <section className={`${estilos.ancho} ${estilos.portada}`} aria-labelledby="titulo-landing">
          <div className={estilos.portadaTexto}>
            <div className={estilos.marcaHero}>
              <MarcaAnimada
                tamano={180}
                fondo="auto"
                decorativa
                className={estilos.marcaHeroAnimada}
              />
            </div>
            <h1 id="titulo-landing" className={estilos.titular}>
              {portada.antes}
              <em>{portada.resaltado}</em>
              {portada.despues}
            </h1>
            <p className={estilos.lema}>{portada.lema}</p>
            <Button to="/login" variante="acento">
              {LANDING.iniciarSesion}
            </Button>
            <p className={estilos.hecho}>{portada.hecho}</p>
          </div>
          <EstanteriaViva
            paso={estante.paso}
            pausado={estante.pausado}
            alternarPausa={estante.alternarPausa}
          />
        </section>

        <section className={`${estilos.ancho} ${estilos.indice}`} aria-labelledby="t-indice">
          <div className={estilos.cabeceraIndice}>
            <h2 id="t-indice">{indice.titulo}</h2>
            <p>{indice.detalle}</p>
          </div>
          <IndiceDeCategorias />
        </section>

        <section className={estilos.recorrido} aria-labelledby="t-recorrido">
          <div className={estilos.ancho}>
            <h2 id="t-recorrido" className={estilos.tituloRecorrido}>
              {recorrido.titulo}
            </h2>
            <div className={estilos.recorridoGrilla}>
              {observable && (
                <div className={estilos.pegajosa} aria-hidden="true">
                  <EtiquetaEquipo
                    {...equipoDeEjemplo}
                    estado={etapa.estado}
                    estadoTexto={etapa.texto}
                    compacta={esMovil}
                  />
                  <ol className={estilos.sellos}>
                    {recorrido.etapas.map((e, i) => (
                      <li key={e.estado} data-hecho={i <= activa ? 'si' : 'no'}>
                        <IconoEstado estado={e.estado} tamano={16} />
                        {e.texto}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <ol className={estilos.etapas} style={{ '--progreso': activa / ultima }}>
                {recorrido.etapas.map((e, indiceEtapa) => (
                  <li
                    key={e.estado}
                    ref={registrar(indiceEtapa)}
                    data-etapa={indiceEtapa}
                    data-hecha={observable && indiceEtapa <= activa ? 'si' : 'no'}
                    className={estilos.etapa}
                  >
                    <p className={estilos.actor}>
                      {recorrido.actua} <strong>{e.actor}</strong>
                    </p>
                    <h3>{e.titulo}</h3>
                    <p>{e.detalle}</p>
                    {e.aviso && <p className={estilos.aviso}>{e.aviso}</p>}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className={`${estilos.ancho} ${estilos.seccionDemo}`} aria-labelledby="t-demo">
          <DemoCicloEquipo />
        </section>

        <section className={`${estilos.ancho} ${estilos.dentro}`} aria-labelledby="t-dentro">
          <div className={estilos.cabeceraDentro}>
            <h2 id="t-dentro">{dentro.titulo}</h2>
            <p>{dentro.detalle}</p>
          </div>
          <PorDentro paso={estante.paso} />
        </section>

        <section className={`${estilos.ancho} ${estilos.reglas}`} aria-labelledby="t-reglas">
          <h2 id="t-reglas">{reglas.titulo}</h2>
          <ul>
            {reglas.items.map(([regla, detalle]) => (
              <li key={regla}>
                <b>{regla}</b>
                <span>{detalle}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={estilos.cierre} aria-labelledby="t-cierre">
          <div className={`${estilos.ancho} ${estilos.cierreInterior}`}>
            <div>
              <h2 id="t-cierre">{cierre.titulo}</h2>
              <p>{cierre.detalle}</p>
            </div>
            <Button to="/login" variante="acento">
              {LANDING.iniciarSesion}
            </Button>
          </div>
        </section>
      </main>

      <footer className={estilos.pie}>{LANDING.pie(ahora.getFullYear())}</footer>
    </div>
  )
}
