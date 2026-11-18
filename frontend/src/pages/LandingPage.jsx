import Button from '../components/ui/Button.jsx'
import EtiquetaEquipo from '../components/ui/EtiquetaEquipo.jsx'
import IndiceDeCategorias from '../components/ui/IndiceDeCategorias.jsx'
import InterruptorDeTema from '../components/ui/InterruptorDeTema.jsx'
import { LANDING } from '../constants/landing.js'
import { TEXTOS } from '../constants/messages.js'
import { useConsulta } from '../hooks/useConsulta.js'
import { useEtapaActiva } from '../hooks/useEtapaActiva.js'
import logo from '../assets/logo-techasset.svg'
import estilos from './LandingPage.module.css'

const { portada, equipoDeEjemplo, indice, recorrido, reglas, cierre } = LANDING

/**
 * Landing pública. La historia es el ciclo real de un equipo. La etiqueta que cambia de estado es un adorno
 * (aria-hidden, sin foco): las cuatro etapas se leen completas con o sin ella y con prefers-reduced-motion.
 */
export default function LandingPage({ ahora = new Date() }) {
  const { activa, registrar, observable } = useEtapaActiva(recorrido.etapas.length)
  const esMovil = useConsulta('(max-width: 860px)')
  const etapa = recorrido.etapas[activa]

  return (
    <div className={estilos.pagina}>
      <a className={estilos.saltar} href="#contenido">
        {LANDING.saltar}
      </a>
      <header className={estilos.cabecera}>
        <span className={estilos.marca}>
          <img src={logo} width="36" height="36" alt="" />
          {TEXTOS.nombreProducto}
        </span>
        <div className={estilos.acciones}>
          <InterruptorDeTema />
          <Button to="/login">{LANDING.iniciarSesion}</Button>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className={estilos.principal}>
        <section className={`${estilos.ancho} ${estilos.portada}`} aria-labelledby="titulo-landing">
          <div>
            <h1 id="titulo-landing" className={estilos.titular}>
              {portada.antes}
              <em>{portada.resaltado}</em>
              {portada.despues}
            </h1>
            <p className={estilos.lema}>{portada.lema}</p>
            <Button to="/login" variante="acento">
              {LANDING.iniciarSesion}
            </Button>
          </div>
          <EtiquetaEquipo
            {...equipoDeEjemplo}
            estado="disponible"
            estadoTexto="Disponible"
            className={estilos.colgada}
            aria-hidden="true"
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
                </div>
              )}
              <ol className={estilos.etapas}>
                {recorrido.etapas.map((e, indiceEtapa) => (
                  <li
                    key={e.estado}
                    ref={registrar(indiceEtapa)}
                    data-etapa={indiceEtapa}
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
