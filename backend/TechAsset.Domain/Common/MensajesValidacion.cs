namespace TechAsset.Domain.Common;

/// <summary>
/// Única fuente de los mensajes mostrados al usuario, tanto de validación como de reglas del dominio. Deben ser idénticos a
/// frontend/src/constants/messages.js (una prueba del frontend lo comprueba). Cada mensaje dice qué corregir; no hay
/// mensajes ambiguos como "Error". Vive en Domain para que las entidades lancen excepciones con estos mismos textos.
/// </summary>
public static class MensajesValidacion
{
    public const string CorreoVacio = "Ingresa tu correo institucional.";
    public const string CorreoFormatoInvalido =
        "El correo no tiene un formato válido. Ejemplo: nombre.apellido@innovatech.com.pe";
    public const string CorreoDemasiadoLargo = "El correo no puede superar los 150 caracteres.";
    public const string ContrasenaVacia = "Ingresa tu contraseña.";
    public const string ContrasenaDemasiadoLarga = "La contraseña no puede superar los 128 caracteres.";
    public const string CredencialesInvalidas =
        "El correo o la contraseña no son correctos. Revisa ambos datos e inténtalo de nuevo.";
    public const string DemasiadosIntentos =
        "Has realizado demasiados intentos. Espera 1 minuto y vuelve a intentarlo.";

    public const string ErrorConexion =
        "No pudimos conectar con TechAsset. Revisa tu conexión e inténtalo nuevamente.";
    public const string ErrorServidor =
        "TechAsset no está disponible en este momento. Inténtalo de nuevo en unos minutos.";
    public const string SinPermiso = "No tienes permiso para realizar esta acción.";
    public const string SesionTerminada = "Tu sesión terminó. Inicia sesión de nuevo.";
    public const string SesionMaxima = "Tu sesión llegó a su duración máxima. Inicia sesión de nuevo.";

    // Usuarios
    public const string NombreCompletoVacio = "Ingresa el nombre completo.";
    public const string NombreCompletoDemasiadoLargo = "El nombre no puede superar los 120 caracteres.";
    public const string NombresVacios = "Ingresa los nombres.";
    public const string NombresDemasiadoLargos = "Los nombres no pueden superar los 100 caracteres.";
    public const string ApellidosVacios = "Ingresa los apellidos.";
    public const string ApellidosDemasiadoLargos = "Los apellidos no pueden superar los 100 caracteres.";
    public const string AreaVacia = "Ingresa el área.";
    public const string AreaDemasiadoLarga = "El área no puede superar los 100 caracteres.";
    public const string NombresFormatoInvalido =
        "Los nombres solo admiten letras, espacios, apóstrofo, punto y guion. Ejemplo: María José";
    public const string ApellidosFormatoInvalido =
        "Los apellidos solo admiten letras, espacios, apóstrofo, punto y guion. Ejemplo: De la Cruz";
    public const string AreaFormatoInvalido = "El área debe contener letras. Ejemplo: Contabilidad";
    public const string CorreoUsuarioVacio = "Ingresa el correo institucional.";
    public const string CorreoYaRegistrado = "Ese correo ya está registrado.";
    public const string RolVacio = "Selecciona un rol.";
    public const string RolInvalido = "Selecciona un rol de la lista.";
    public const string ContrasenaInicialVacia = "Ingresa la contraseña inicial.";
    public const string ContrasenaInicialDemasiadoLarga = "La contraseña no puede superar los 72 caracteres.";
    public const string ContrasenaInicialRequisitos =
        "La contraseña debe tener entre 8 y 72 caracteres, con al menos una letra y un número.";
    public const string UsuarioRegistrado = "Usuario registrado.";
    public const string EstadoUsuarioVacio = "Indica si el usuario queda habilitado o deshabilitado.";
    public const string SoloAdministradorDeshabilita = "Solo un Administrador puede deshabilitar o habilitar usuarios.";
    public const string NoPuedeDeshabilitarseASiMismo = "No puedes deshabilitar tu propia cuenta.";
    public const string UltimoAdministradorActivo = "No se puede deshabilitar al último Administrador activo.";

    // Equipos
    public const string CodigoPatrimonialVacio = "Ingresa el código patrimonial.";
    public const string CodigoPatrimonialInvalido =
        "El código patrimonial solo admite letras, números y los signos . _ / -, sin espacios (máximo 50 caracteres). Ejemplo: INV-0042";
    public const string CodigoPatrimonialYaRegistrado = "Ese código patrimonial ya está registrado.";
    public const string EquipoNombreVacio = "Ingresa el nombre del equipo.";
    public const string EquipoNombreDemasiadoLargo = "El nombre del equipo no puede superar los 100 caracteres.";
    public const string MarcaVacia = "Ingresa la marca.";
    public const string MarcaDemasiadoLarga = "La marca no puede superar los 50 caracteres.";
    public const string EquipoNombreFormatoInvalido =
        "El nombre del equipo debe contener letras o números. Ejemplo: Laptop Dell Latitude 5440";
    public const string MarcaFormatoInvalido = "La marca debe contener letras o números. Ejemplo: Lenovo";
    public const string CategoriaVacia = "Selecciona una categoría.";
    public const string CategoriaInvalida = "Selecciona una categoría de la lista.";
    public const string EstadoEquipoVacio = "Selecciona un estado.";
    public const string EstadoEquipoInvalido = "Selecciona un estado de la lista.";
    public const string EquipoRegistrado = "Equipo registrado.";
    public const string EquipoDadoDeBaja = "El equipo está dado de baja y su estado ya no cambia.";
    public const string EstadoPrestadoSoloPorPrestamo =
        "El estado «Prestado» solo cambia al aprobar o devolver un préstamo.";
    public const string EquipoConPrestamoActivo =
        "El equipo tiene un préstamo activo: registra primero su devolución.";
    public const string TransicionDeEstadoInvalida = "El equipo no puede pasar a ese estado desde el estado actual.";

    // Préstamos
    public const string ColaboradorVacio = "Selecciona al colaborador que recibe el equipo.";
    public const string ColaboradorNoEncontrado = "El colaborador seleccionado no existe o está deshabilitado.";
    public const string EquipoVacio = "Selecciona un equipo.";
    public const string EquipoNoEncontrado = "El equipo seleccionado no existe.";
    public const string FechaPrestamoVacia = "Ingresa la fecha del préstamo.";
    public const string FechaPrestamoPasada = "La fecha del préstamo no puede ser anterior a hoy.";
    public const string FechaDevolucionVacia = "Ingresa la fecha de devolución.";
    public const string FechaDevolucionNoPosterior = "La fecha de devolución debe ser posterior a la fecha de préstamo.";
    public const string FechaDevolucionRealAnterior =
        "La fecha de devolución no puede ser anterior a la fecha del préstamo.";
    public const string FechaDevolucionRealFutura = "La fecha de devolución no puede ser posterior a hoy.";
    public const string ObservacionesVacias = "Ingresa las observaciones de la devolución.";
    public const string ObservacionesDemasiadoLargas = "Las observaciones no pueden superar los 500 caracteres.";
    public const string MotivoDemasiadoLargo = "El motivo no puede superar los 500 caracteres.";
    public const string EquipoYaPrestado = "Ese equipo ya tiene un préstamo activo.";
    public const string EquipoEnMantenimiento = "El equipo está en mantenimiento y no se puede prestar.";
    public const string EquipoNoDisponible = "El equipo no está disponible para prestarse.";
    public const string PrestamoRegistrado = "Solicitud de préstamo registrada.";
    public const string PrestamoSoloPendientePuedeDecidirse = "Solo se puede aprobar o rechazar un préstamo pendiente.";
    public const string PrestamoSoloActivoSeDevuelve = "Solo se puede devolver un préstamo activo.";
    public const string PrestamoDeOtroEquipo = "El préstamo no corresponde a ese equipo.";
    public const string UsuarioDeshabilitado = "Tu cuenta está deshabilitada.";
    public const string EquipoCambioConcurrente =
        "El equipo fue modificado por otra persona al mismo tiempo. Actualiza la pantalla e inténtalo de nuevo.";

    public const string ParametroInvalido = "El valor indicado no es válido.";
    public const string OrdenInvalido = "Elige una columna de la lista para ordenar.";
    public const string DireccionInvalida = "El orden debe ser ascendente o descendente.";
    public const string RangoDeFechasInvalido = "La fecha inicial no puede ser posterior a la fecha final.";

    public static string CorreoDominioNoInstitucional(string dominio) =>
        $"Usa tu correo institucional (termina en @{dominio}).";
}
