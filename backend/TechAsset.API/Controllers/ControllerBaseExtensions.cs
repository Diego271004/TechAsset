using System.Diagnostics;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using TechAsset.API.Contracts;
using TechAsset.Application.Common;
using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;

namespace TechAsset.API.Controllers;

/// <summary>Nombres de rol: coinciden con los valores del enumerado RolUsuario.</summary>
public static class Roles
{
    public const string Administrador = nameof(RolUsuario.Administrador);
    public const string Colaborador = nameof(RolUsuario.Colaborador);
    public const string ResponsableTecnologia = nameof(RolUsuario.ResponsableTecnologia);
}

/// <summary>
/// Políticas de autorización por rol (RN-09 y S-10). El Administrador gestiona usuarios y ve todo, pero NO aprueba
/// préstamos; el Responsable de Tecnología aprueba, rechaza y registra devoluciones; el Colaborador solo solicita.
/// </summary>
public static class Politicas
{
    public const string GestionUsuarios = "GestionUsuarios";
    public const string GestionEquipos = "GestionEquipos";
    public const string SolicitarPrestamos = "SolicitarPrestamos";
    public const string DecidirPrestamos = "DecidirPrestamos";
    public const string Gestion = "Gestion"; // dashboard, reportes y préstamos activos
    public const string Movimientos = "Movimientos";

    public static void Registrar(AuthorizationOptions opciones)
    {
        opciones.AddPolicy(GestionUsuarios, politica => politica.RequireRole(Roles.Administrador));
        opciones.AddPolicy(GestionEquipos, politica => politica.RequireRole(Roles.Administrador, Roles.ResponsableTecnologia));
        opciones.AddPolicy(SolicitarPrestamos, politica => politica.RequireRole(Roles.Colaborador));
        opciones.AddPolicy(DecidirPrestamos, politica => politica.RequireRole(Roles.ResponsableTecnologia));
        opciones.AddPolicy(Gestion, politica => politica.RequireRole(Roles.Administrador, Roles.ResponsableTecnologia));
        opciones.AddPolicy(Movimientos, politica => politica.RequireRole(Roles.Administrador));
    }
}

/// <summary>
/// Un parámetro de la URL que no se puede leer (por ejemplo una fecha mal escrita) responde 400 con el campo, en el mismo
/// formato que los demás errores; sin esto el valor se ignoraría en silencio y el listado saldría sin ese filtro.
/// </summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class ParametrosDeConsultaValidosAttribute : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext contexto)
    {
        if (contexto.ModelState.IsValid)
        {
            return;
        }
        var errores = contexto.ModelState
            .Where(campo => campo.Value?.Errors.Count > 0)
            .ToDictionary(
                campo => campo.Key.Length == 0 ? "consulta" : char.ToLowerInvariant(campo.Key[0]) + campo.Key[1..],
                _ => new[] { MensajesValidacion.ParametroInvalido });
        contexto.Result = ControllerBaseExtensions.DatosInvalidos(errores);
    }
}

/// <summary>[FromBody] que permite el cuerpo vacío: el controlador lo trata como datos ausentes y recibe los mensajes del validador.</summary>
[AttributeUsage(AttributeTargets.Parameter)]
public sealed class CuerpoOpcionalAttribute : FromBodyAttribute
{
    public CuerpoOpcionalAttribute()
    {
        EmptyBodyBehavior = Microsoft.AspNetCore.Mvc.ModelBinding.EmptyBodyBehavior.Allow;
    }
}

public static class ControllerBaseExtensions
{
    private const string TipoBadRequest = "https://tools.ietf.org/html/rfc9110#section-15.5.1";
    private const string TituloDatosInvalidos = "Revisa los datos ingresados.";

    public static Guid ObtenerUsuarioId(this ClaimsPrincipal usuario) =>
        Guid.Parse(usuario.FindFirst(JwtRegisteredClaimNames.Sub)!.Value);

    public static RolUsuario ObtenerRol(this ClaimsPrincipal usuario) =>
        Enum.Parse<RolUsuario>(usuario.FindFirst(NombresDeClaims.Rol)!.Value);

    public static Actor ObtenerActor(this ClaimsPrincipal usuario) => new(usuario.ObtenerUsuarioId(), usuario.ObtenerRol());

    public static BadRequestObjectResult DatosInvalidos(IReadOnlyDictionary<string, string[]> errores)
    {
        var problema = new ValidationProblemDetails(errores.ToDictionary(error => error.Key, error => error.Value))
        {
            Type = TipoBadRequest,
            Title = TituloDatosInvalidos,
            Status = StatusCodes.Status400BadRequest,
        };
        return new BadRequestObjectResult(problema) { ContentTypes = { "application/problem+json" } };
    }

    /// <summary>Traduce un resultado de caso de uso a HTTP: 200 (o lo que indique <paramref name="exito"/>), 400, 403, 404 o 409.</summary>
    public static IActionResult Traducir<T>(
        this ControllerBase controlador, ResultadoOperacion<T> resultado, Func<T, IActionResult>? exito = null) =>
        resultado.Estado switch
        {
            EstadoOperacion.Exitoso => exito is null ? controlador.Ok(resultado.Valor) : exito(resultado.Valor!),
            EstadoOperacion.DatosInvalidos => DatosInvalidos(resultado.Errores),
            EstadoOperacion.NoEncontrado => controlador.NotFound(),
            EstadoOperacion.SinPermiso => controlador.StatusCode(StatusCodes.Status403Forbidden),
            EstadoOperacion.Conflicto =>
                controlador.Conflict(new MensajeResponse(resultado.Mensaje!, resultado.Codigo, resultado.Campo)),
            _ => throw new InvalidOperationException($"Estado de operación no contemplado: {resultado.Estado}"),
        };

    /// <summary>El cuerpo recibido, o <paramref name="vacio"/> (todos los campos ausentes) si no llegó o tenía un JSON mal formado.</summary>
    public static T CuerpoOVacio<T>(this ControllerBase controlador, T? dto, T vacio) where T : class =>
        controlador.ModelState.IsValid && dto is not null ? dto : vacio;

    public static IActionResult Creado<T>(this ControllerBase controlador, ResultadoOperacion<T> resultado) =>
        controlador.Traducir(resultado, valor => controlador.StatusCode(StatusCodes.Status201Created, valor));

    /// <summary>
    /// El cuerpo de todo caso de uso con datos: toma el cuerpo (o el vacío), el actor autenticado, llama al caso de uso y
    /// traduce el resultado a HTTP (201 si <paramref name="creado"/>, 200 si no).
    /// </summary>
    public static async Task<IActionResult> Ejecutar<TDto, T>(
        this ControllerBase controlador, TDto? dto, TDto vacio, Func<TDto, Actor, Task<ResultadoOperacion<T>>> caso, bool creado = false)
        where TDto : class
    {
        var resultado = await caso(controlador.CuerpoOVacio(dto, vacio), controlador.User.ObtenerActor());
        return creado ? controlador.Creado(resultado) : controlador.Traducir(resultado);
    }

    public static IActionResult Traducir(this ControllerBase controlador, ResultadoAutenticacion resultado) =>
        resultado.Estado switch
        {
            EstadoAutenticacion.Exitoso => controlador.Ok(resultado.Respuesta),
            EstadoAutenticacion.DatosInvalidos => DatosInvalidos(resultado.Errores),
            EstadoAutenticacion.CredencialesInvalidas or EstadoAutenticacion.SesionInvalida or EstadoAutenticacion.SesionMaxima =>
                controlador.Unauthorized(new MensajeResponse(resultado.Mensaje!)),
            _ => throw new UnreachableException($"Estado de autenticación no contemplado: {resultado.Estado}"),
        };
}
