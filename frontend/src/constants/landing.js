export const LANDING = Object.freeze({
  saltar: 'Saltar al contenido',
  navegacionPrincipal: 'Principal',
  iniciarSesion: 'Iniciar sesión',
  portada: {
    sobretitulo: 'Innovatech Solutions S.A.C.',
    titulo: 'Controla el inventario y los préstamos de tus equipos tecnológicos',
    detalle:
      'TechAsset reúne en un solo sistema el registro de equipos, la aprobación de préstamos y su historial, en lugar de hojas de cálculo.',
  },
  queOfrece: {
    titulo: 'Qué puedes hacer con TechAsset',
    bloques: [
      {
        icono: 'lista',
        titulo: 'Inventario siempre actualizado',
        texto:
          'Cada equipo tiene su código patrimonial, su categoría y su estado: Disponible, Prestado, Mantenimiento o Baja.',
      },
      {
        icono: 'prestamos',
        titulo: 'Préstamos y devoluciones con trazabilidad',
        texto:
          'Cada préstamo registra quién lo solicitó, quién lo aprobó y las observaciones de su devolución.',
      },
      {
        icono: 'dashboard',
        titulo: 'Indicadores para decidir',
        texto:
          'Un tablero muestra cuántos equipos hay, cuáles están disponibles, prestados o en mantenimiento, y qué área los usa más.',
      },
    ],
  },
  comoFunciona: {
    titulo: 'Cómo funciona',
    pasos: [
      {
        tipo: 'pendiente',
        etiqueta: 'Solicitud',
        titulo: 'El colaborador solicita',
        texto: 'Elige un equipo disponible y registra su solicitud de préstamo.',
      },
      {
        tipo: 'aprobada',
        etiqueta: 'Aprobación',
        titulo: 'El responsable aprueba',
        texto:
          'El Responsable de Tecnología revisa la solicitud; al aprobarla, el equipo pasa a Prestado.',
      },
      {
        tipo: 'disponible',
        etiqueta: 'Devolución',
        titulo: 'Se registra la devolución',
        texto: 'Al devolverlo se anotan las observaciones y el equipo vuelve a Disponible.',
      },
    ],
  },
  quienUsa: {
    titulo: 'Quién usa TechAsset',
    roles: [
      {
        nombre: 'Administrador',
        texto: 'Gestiona usuarios y equipos, supervisa los préstamos y consulta los reportes.',
      },
      {
        nombre: 'Responsable de Tecnología',
        texto:
          'Registra equipos, aprueba los préstamos, registra las devoluciones y consulta el inventario.',
      },
      {
        nombre: 'Colaborador',
        texto: 'Solicita préstamos, consulta su historial y la disponibilidad de los equipos.',
      },
    ],
  },
  pie: (anio) => `Curso Construcción de Software · ${anio}`,
})
