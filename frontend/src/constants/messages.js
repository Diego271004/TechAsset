export const DOMINIO_INSTITUCIONAL =
  import.meta.env?.VITE_DOMINIO_INSTITUCIONAL ?? 'innovatech.com.pe'

export const MENSAJES = Object.freeze({
  correoVacio: 'Ingresa tu correo institucional.',
  correoFormatoInvalido:
    'El correo no tiene un formato válido. Ejemplo: nombre.apellido@innovatech.com.pe',
  correoDemasiadoLargo: 'El correo no puede superar los 254 caracteres.',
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
  todos: 'Todos',
  limpiar: 'Limpiar',
  limpiarFiltros: 'Limpiar filtros',
  anterior: 'Anterior',
  siguiente: 'Siguiente',
  paginacion: 'Paginación',
  cambiarAModoOscuro: 'Cambiar a modo oscuro',
  cambiarAModoClaro: 'Cambiar a modo claro',
  advertenciaIrreversible: 'Esta acción no se puede deshacer.',

  sinPermisoTitulo: 'Sin permiso',
  paginaNoEncontrada: 'No encontramos esa página.',
  paginaNoEncontradaDetalle: 'Esta página no existe o cambió de dirección.',
  volverAlInicio: 'Volver al inicio',
})
