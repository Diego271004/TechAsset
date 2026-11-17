
namespace TechAsset.Application.Common;

/// <summary>
/// Única fuente de los mensajes mostrados al usuario. Deben ser idénticos a
/// frontend/src/constants/messages.js (una prueba del frontend lo comprueba).
/// Cada mensaje dice qué corregir; no hay mensajes ambiguos como "Error".
/// Los mensajes de reglas del dominio viven en MensajesDominio y aquí solo se reexponen.
/// </summary>
public static class MensajesValidacion
{
    public const string CorreoVacio = "Ingresa tu correo institucional.";
    public const string CorreoFormatoInvalido =
        "El correo no tiene un formato válido. Ejemplo: nombre.apellido@innovatech.com.pe";
    public const string CorreoDemasiadoLargo = "El correo no puede superar los 254 caracteres.";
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

    public const string NombreCompletoVacio = "Ingresa el nombre completo.";
    public const string NombreCompletoDemasiadoLargo = "El nombre no puede superar los 120 caracteres.";
    public const string CorreoUsuarioVacio = "Ingresa el correo institucional.";
    public const string CorreoYaRegistrado = "Ese correo ya está registrado.";
    public const string RolVacio = "Selecciona un rol.";
    public const string RolInvalido = "Selecciona un rol de la lista.";
    public const string ContrasenaInicialVacia = "Ingresa la contraseña inicial.";
    public const string ContrasenaInicialDemasiadoLarga = "La contraseña no puede superar los 72 caracteres.";
    public const string ContrasenaInicialRequisitos =
        "La contraseña debe tener entre 8 y 72 caracteres, con al menos una letra y un número.";
    public const string UsuarioRegistrado = "Usuario registrado.";

    public static string CorreoDominioNoInstitucional(string dominio) =>
        $"Usa tu correo institucional (termina en @{dominio}).";
}
