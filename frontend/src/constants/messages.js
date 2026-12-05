export const DOMINIO_INSTITUCIONAL =
  import.meta.env?.VITE_DOMINIO_INSTITUCIONAL ?? 'innovatech.com.pe'

export const MENSAJES = Object.freeze({
  parametroInvalido: 'El valor indicado no es válido.',
  ordenInvalido: 'Elige una columna de la lista para ordenar.',
  direccionInvalida: 'El orden debe ser ascendente o descendente.',
  rangoDeFechasInvalido: 'La fecha inicial no puede ser posterior a la fecha final.',
  correoVacio: 'Ingresa tu correo institucional.',
  correoFormatoInvalido:
    'El correo no tiene un formato válido. Ejemplo: nombre.apellido@innovatech.com.pe',
  correoDemasiadoLargo: 'El correo no puede superar los 150 caracteres.',
  contrasenaVacia: 'Ingresa tu contraseña.',
  contrasenaDemasiadoLarga: 'La contraseña no puede superar los 128 caracteres.',
  credencialesInvalidas:
    'El correo o la contraseña no son correctos. Revisa ambos datos e inténtalo de nuevo.',
  demasiadosIntentos: 'Has realizado demasiados intentos. Espera 1 minuto y vuelve a intentarlo.',

  errorConexion: 'No pudimos conectar con TechAsset. Revisa tu conexión e inténtalo nuevamente.',
  errorServidor:
    'TechAsset no está disponible en este momento. Inténtalo de nuevo en unos minutos.',
  sinPermiso: 'No tienes permiso para realizar esta acción.',
  sesionTerminada: 'Tu sesión terminó. Inicia sesión de nuevo.',

  nombreCompletoVacio: 'Ingresa el nombre completo.',
  nombreCompletoDemasiadoLargo: 'El nombre no puede superar los 120 caracteres.',
  correoUsuarioVacio: 'Ingresa el correo institucional.',
  correoYaRegistrado: 'Ese correo ya está registrado.',
  rolVacio: 'Selecciona un rol.',
  rolInvalido: 'Selecciona un rol de la lista.',
  contrasenaInicialVacia: 'Ingresa la contraseña inicial.',
  contrasenaInicialDemasiadoLarga: 'La contraseña no puede superar los 72 caracteres.',
  contrasenaInicialRequisitos:
    'La contraseña debe tener entre 8 y 72 caracteres, con al menos una letra y un número.',
  usuarioRegistrado: 'Usuario registrado.',

  nombresVacios: 'Ingresa los nombres.',
  nombresDemasiadoLargos: 'Los nombres no pueden superar los 100 caracteres.',
  apellidosVacios: 'Ingresa los apellidos.',
  apellidosDemasiadoLargos: 'Los apellidos no pueden superar los 100 caracteres.',
  areaVacia: 'Ingresa el área.',
  areaDemasiadoLarga: 'El área no puede superar los 100 caracteres.',
  nombresFormatoInvalido:
    'Los nombres solo admiten letras, espacios, apóstrofo, punto y guion. Ejemplo: María José',
  apellidosFormatoInvalido:
    'Los apellidos solo admiten letras, espacios, apóstrofo, punto y guion. Ejemplo: De la Cruz',
  areaFormatoInvalido: 'El área debe contener letras. Ejemplo: Contabilidad',
  estadoUsuarioVacio: 'Indica si el usuario queda habilitado o deshabilitado.',
  soloAdministradorDeshabilita: 'Solo un Administrador puede deshabilitar o habilitar usuarios.',
  noPuedeDeshabilitarseASiMismo: 'No puedes deshabilitar tu propia cuenta.',
  ultimoAdministradorActivo: 'No se puede deshabilitar al último Administrador activo.',
  codigoPatrimonialVacio: 'Ingresa el código patrimonial.',
  codigoPatrimonialInvalido:
    'El código patrimonial solo admite letras, números y los signos . _ / -, sin espacios (máximo 50 caracteres). Ejemplo: INV-0042',
  codigoPatrimonialYaRegistrado: 'Ese código patrimonial ya está registrado.',
  equipoNombreVacio: 'Ingresa el nombre del equipo.',
  equipoNombreDemasiadoLargo: 'El nombre del equipo no puede superar los 100 caracteres.',
  marcaVacia: 'Ingresa la marca.',
  marcaDemasiadoLarga: 'La marca no puede superar los 50 caracteres.',
  equipoNombreFormatoInvalido:
    'El nombre del equipo debe contener letras o números. Ejemplo: Laptop Dell Latitude 5440',
  marcaFormatoInvalido: 'La marca debe contener letras o números. Ejemplo: Lenovo',
  categoriaVacia: 'Selecciona una categoría.',
  categoriaInvalida: 'Selecciona una categoría de la lista.',
  estadoEquipoVacio: 'Selecciona un estado.',
  estadoEquipoInvalido: 'Selecciona un estado de la lista.',
  equipoRegistrado: 'Equipo registrado.',
  equipoDadoDeBaja: 'El equipo está dado de baja y su estado ya no cambia.',
  estadoPrestadoSoloPorPrestamo:
    'El estado «Prestado» solo cambia al aprobar o devolver un préstamo.',
  equipoConPrestamoActivo: 'El equipo tiene un préstamo activo: registra primero su devolución.',
  transicionDeEstadoInvalida: 'El equipo no puede pasar a ese estado desde el estado actual.',
  equipoVacio: 'Selecciona un equipo.',
  equipoNoEncontrado: 'El equipo seleccionado no existe.',
  fechaPrestamoVacia: 'Ingresa la fecha del préstamo.',
  fechaPrestamoPasada: 'La fecha del préstamo no puede ser anterior a hoy.',
  fechaDevolucionVacia: 'Ingresa la fecha de devolución.',
  fechaDevolucionNoPosterior: 'La fecha de devolución debe ser posterior a la fecha de préstamo.',
  fechaDevolucionRealAnterior:
    'La fecha de devolución no puede ser anterior a la fecha del préstamo.',
  fechaDevolucionRealFutura: 'La fecha de devolución no puede ser posterior a hoy.',
  observacionesVacias: 'Ingresa las observaciones de la devolución.',
  observacionesDemasiadoLargas: 'Las observaciones no pueden superar los 500 caracteres.',
  motivoDemasiadoLargo: 'El motivo no puede superar los 500 caracteres.',
  equipoYaPrestado: 'Ese equipo ya tiene un préstamo activo.',
  equipoEnMantenimiento: 'El equipo está en mantenimiento y no se puede prestar.',
  equipoNoDisponible: 'El equipo no está disponible para prestarse.',
  prestamoRegistrado: 'Solicitud de préstamo registrada.',
  prestamoSoloPendientePuedeDecidirse: 'Solo se puede aprobar o rechazar un préstamo pendiente.',
  prestamoSoloActivoSeDevuelve: 'Solo se puede devolver un préstamo activo.',
  prestamoDeOtroEquipo: 'El préstamo no corresponde a ese equipo.',
  usuarioDeshabilitado: 'Tu cuenta está deshabilitada.',
  colaboradorVacio: 'Selecciona al colaborador que recibe el equipo.',
  colaboradorNoEncontrado: 'El colaborador seleccionado no existe o está deshabilitado.',
  equipoCambioConcurrente:
    'El equipo fue modificado por otra persona al mismo tiempo. Actualiza la pantalla e inténtalo de nuevo.',
})

/** Qué hacer ante cada regla que rechaza una operación (se agrega al mensaje de la regla, que es el del backend). */
export const ACCION_POR_CODIGO = Object.freeze({
  'RN-01': 'Elige otro equipo o espera a que lo devuelvan.',
  'RN-02': 'Elige otro equipo, o pide a Tecnología que lo regrese a Disponible.',
  'RN-03': 'Elige otro equipo.',
  'RN-09': 'Elige a otra persona.',
  'EQ-01': 'Registra primero la devolución del préstamo activo.',
  'EQ-TRANSICION': 'Elige uno de los estados que ofrece la lista.',
  'PR-ESTADO': 'Actualiza la lista para ver su estado actual.',
})

export const textoMostrando = (mostradas, total) => `Mostrando ${mostradas} de ${total}`

export const textoPagina = (numero) => `Página ${numero}`

export const mensajeDominioNoInstitucional = (dominio) =>
  `Usa tu correo institucional (termina en @${dominio}).`

export const textoSinUsuariosCoincidentes = (termino) =>
  `No se encontraron usuarios que coincidan con «${termino}».`

export const TEXTOS = Object.freeze({
  nombreProducto: 'TechAsset',
  empresa: 'Innovatech Solutions S.A.C.',
  lemaLogin: 'Inventario y préstamo de equipos tecnológicos',
  loginEquipos: 'Equipos que puedes consultar',
  loginLaptops: 'Laptops y PCs',
  loginMonitores: 'Monitores y proyectores',
  loginRed: 'Equipos de red',
  tituloLogin: 'Iniciar sesión',
  subtituloLogin: 'Accede con tu correo institucional',
  etiquetaCorreo: 'Correo institucional',
  ayudaCorreo: 'Ejemplo: nombre.apellido@innovatech.com.pe',
  etiquetaContrasena: 'Contraseña',
  mostrar: 'Mostrar',
  ocultar: 'Ocultar',
  avisoBloqMayus: 'Bloq Mayús está activado.',
  botonIngresar: 'Ingresar',
  verificandoCredenciales: 'Verificando credenciales…',
  cancelar: 'Cancelar',
  olvidasteContrasena: '¿Olvidaste tu contraseña?',
  ayudaSoporte: 'Comunícate con Soporte TI de Innovatech para que la restablezcan.',
  cerrarSesion: 'Cerrar sesión',
  seleccionar: 'Selecciona…',
  guardando: 'Guardando…',
  ordenarPor: 'Ordenar por',
  ordenPorDefecto: 'Orden por defecto',
  resultadosTotal: (n) => (n === 1 ? '1 resultado' : `${n} resultados`),
  filtrosActivos: 'Filtros activos',
  quitarFiltro: (nombre) => `Quitar el filtro ${nombre}`,
  busquedaChip: 'Búsqueda',
  todosObligatorios: 'Todos los campos son obligatorios.',
  salirSinGuardarTitulo: '¿Salir sin guardar?',
  salirSinGuardarResumen: ['Lo que escribiste en este formulario se perderá.'],
  salirSinGuardar: 'Salir sin guardar',
  seguirEditando: 'Seguir editando',
  cargando: 'Cargando…',
  volver: 'Volver',
  noHayDatos: 'Todavía no hay registros.',
  menuAbrir: 'Menú',
  menuCerrar: 'Cerrar menú',
  menuContraer: 'Contraer menú',
  menuExpandir: 'Expandir menú',
  migasDePan: 'Migas de pan',
  cerrarAviso: 'Cerrar aviso',
  hoyEs: 'Hoy',

  tituloUsuarios: 'Usuarios',
  nuevoUsuario: 'Nuevo usuario',
  tituloRegistrarUsuario: 'Registrar usuario',
  registrarUsuario: 'Registrar usuario',
  buscarUsuarios: 'Buscar usuarios',
  ayudaBuscarUsuarios: 'Filtra por nombre, correo institucional o rol',
  etiquetaNombreCompleto: 'Nombre completo',
  etiquetaRol: 'Rol',
  etiquetaEstadoCuenta: 'Estado de la cuenta',
  cuentaActiva: 'Activa',
  cuentaInactiva: 'Inactiva',
  etiquetaContrasenaInicial: 'Contraseña inicial',
  activo: 'Activo',
  inactivo: 'Inactivo',
  ayudaContrasenaInicial: 'Entre 8 y 72 caracteres, con al menos una letra y un número.',

  tituloDashboard: 'Inicio',
  tituloAyuda: 'Ayuda',
  subtituloAyuda: 'Lo que significan el código, los estados y el recorrido de un préstamo.',
  inicioSinIndicadores:
    'Los indicadores del inventario aparecerán aquí cuando haya equipos y préstamos registrados.',
  sinUsuarios: 'Aún no hay usuarios. Registra el primero.',
  reintentar: 'Reintentar',
  sinResultadosConFiltros: 'No hay resultados con esos filtros.',
  fechaFormatoInvalido: 'Escribe la fecha como dd/mm/aaaa. Ejemplo: 25/11/2026.',
  todos: 'Todos',
  limpiar: 'Limpiar',
  limpiarFiltros: 'Limpiar filtros',
  quitarTodosLosFiltros: 'Quitar todos los filtros',
  anterior: 'Anterior',
  siguiente: 'Siguiente',
  paginacion: 'Paginación',
  cambiarAModoOscuro: 'Cambiar a modo oscuro',
  cambiarAModoClaro: 'Cambiar a modo claro',
  tamanoDeLetra: 'Tamaño de letra',
  letraNormal: 'Normal',
  letraGrande: 'Grande',
  letraMuyGrande: 'Muy grande',
  advertenciaIrreversible: 'Esta acción no se puede deshacer.',

  sinPermisoTitulo: 'Sin permiso',
  paginaNoEncontrada: 'No encontramos esa página.',
  paginaNoEncontradaDetalle: 'Esta página no existe o cambió de dirección.',
  volverAlInicio: 'Volver al inicio',
})

// --- sesión
// Espejo de MensajesValidacion.cs que se añade aparte de MENSAJES (la prueba messages.test.js compara ambos con el backend).
export const MENSAJES_DE_SESION = Object.freeze({
  sesionMaxima: 'Tu sesión llegó a su duración máxima. Inicia sesión de nuevo.',
})

// Aviso de sesión por expirar (WCAG 2.2.1) y borrador de formularios.
export const TEXTOS_SESION = Object.freeze({
  avisoTitulo: 'Tu sesión está por terminar',
  avisoDescripcion:
    'Por seguridad, tu sesión se cierra sola. Si sigues trabajando, mantenla abierta; si no, ciérrala ahora.',
  anuncioDosMinutos: 'Tu sesión termina en 2 minutos',
  anuncioTreintaSegundos: 'Tu sesión termina en 30 segundos',
  tiempoRestante: 'Tiempo restante',
  pocosSegundos: 'Quedan pocos segundos.',
  restante: (segundos) => {
    const minutos = Math.floor(segundos / 60)
    const resto = segundos % 60
    return minutos > 0 ? `${minutos} min ${resto} s` : `${resto} s`
  },
  seguirConectado: 'Seguir conectado',
  renovando: 'Renovando tu sesión…',
  sesionRenovada: 'Tu sesión se renovó.',
  noSePudoRenovar: 'No pudimos renovar tu sesión. Inténtalo de nuevo o cierra sesión.',
  borradorRecuperado: 'Recuperamos lo que estabas escribiendo',
  descartarBorrador: 'Descartar borrador',
  borradorDescartado: 'Borrador descartado.',
})
