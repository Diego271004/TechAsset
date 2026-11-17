import BloqueCaracteristica from '../components/ui/BloqueCaracteristica.jsx'
import Button from '../components/ui/Button.jsx'
import Insignia from '../components/ui/Insignia.jsx'
import InterruptorDeTema from '../components/ui/InterruptorDeTema.jsx'
import PortadaDeInicio from '../components/ui/PortadaDeInicio.jsx'
import { LANDING } from '../constants/landing.js'
import { TEXTOS } from '../constants/messages.js'
import logo from '../assets/logo-techasset.svg'
import estilos from './LandingPage.module.css'

/** Página pública de bienvenida: presenta el sistema y lleva al login. No recoge datos. */
export default function LandingPage({ ahora = new Date() }) {
  const { portada, queOfrece, comoFunciona, quienUsa } = LANDING

  return (
    <div className={estilos.pagina}>
      <a className={estilos.saltar} href="#contenido">
        {LANDING.saltar}
      </a>
      <header className={estilos.encabezado}>
        <div className={estilos.marca}>
          <img src={logo} width="40" height="40" alt="" />
          <span>{TEXTOS.nombreProducto}</span>
        </div>
        <div className={estilos.acciones}>
          <InterruptorDeTema />
          <Button to="/login">{LANDING.iniciarSesion}</Button>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className={estilos.contenido}>
        <PortadaDeInicio
          id="titulo-portada"
          nivel={1}
          sobretitulo={portada.sobretitulo}
          titulo={portada.titulo}
          detalle={portada.detalle}
          accion={{ texto: LANDING.iniciarSesion, to: '/login' }}
        />

        <section className={estilos.seccion} aria-labelledby="titulo-que-ofrece">
          <h2 id="titulo-que-ofrece">{queOfrece.titulo}</h2>
          <div className={estilos.rejilla}>
            {queOfrece.bloques.map((bloque) => (
              <BloqueCaracteristica key={bloque.titulo} icono={bloque.icono} titulo={bloque.titulo}>
                {bloque.texto}
              </BloqueCaracteristica>
            ))}
          </div>
        </section>

        <section className={estilos.seccion} aria-labelledby="titulo-como-funciona">
          <h2 id="titulo-como-funciona">{comoFunciona.titulo}</h2>
          <ol className={estilos.pasos}>
            {comoFunciona.pasos.map((paso) => (
              <li key={paso.titulo} className={estilos.paso}>
                <Insignia tipo={paso.tipo}>{paso.etiqueta}</Insignia>
                <h3>{paso.titulo}</h3>
                <p>{paso.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={estilos.seccion} aria-labelledby="titulo-quien-usa">
          <h2 id="titulo-quien-usa">{quienUsa.titulo}</h2>
          <ul className={estilos.roles}>
            {quienUsa.roles.map((rol) => (
              <li key={rol.nombre}>
                <strong>{rol.nombre}</strong>
                <span>{rol.texto}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={estilos.pie}>
        <p>{LANDING.pie(ahora.getFullYear())}</p>
      </footer>
    </div>
  )
}
