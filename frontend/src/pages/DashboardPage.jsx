import { TEXTOS } from '../constants/messages.js'
import { useAuth } from '../context/AuthContext.jsx'
import { saludoContextual } from '../utils/saludo.js'
import PageHeader from '../components/ui/PageHeader.jsx'

/** Portada provisional: los indicadores del dashboard llegan en la Fase 6. */
export default function DashboardPage({ ahora = new Date() }) {
  const { sesion } = useAuth()

  return (
    <PageHeader
      titulo={TEXTOS.tituloDashboard}
      subtitulo={saludoContextual(sesion?.nombreCompleto, ahora)}
    />
  )
}
