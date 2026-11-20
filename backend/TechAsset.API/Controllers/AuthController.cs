using System.Diagnostics;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TechAsset.API.Contracts;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;

namespace TechAsset.API.Controllers;

/// <summary>Controlador delgado: delega en <see cref="IAuthService"/> y solo traduce el resultado a HTTP (200 / 400 / 401 / 429).</summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    public const string PoliticaLogin = "login";
    public const string PoliticaRenovar = "renovar";

    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(PoliticaLogin)]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)] // la respuesta lleva el token
    [ProducesResponseType(typeof(LoginResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(
        [CuerpoOpcional] LoginRequestDto? dto,
        CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new LoginRequestDto(null, null));
        return this.Traducir(await _authService.IniciarSesionAsync(solicitud, cancellationToken));
    }

    /// <summary>
    /// Renueva la sesión abierta: devuelve un token nuevo con el mismo formato del login. Sin cuerpo. Que la persona siga habilitada
    /// y con el mismo rol lo comprueba SesionVigente al validar el token (un token que no lo cumple recibe 401 antes de llegar aquí).
    /// </summary>
    [HttpPost("renovar")]
    [Authorize]
    [EnableRateLimiting(PoliticaRenovar)]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)] // la respuesta lleva el token
    [ProducesResponseType(typeof(LoginResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Renovar(CancellationToken cancellationToken) =>
        this.Traducir(await _authService.RenovarSesionAsync(
            User.ObtenerUsuarioId(), InicioDeLaSesion(User), cancellationToken));

    /// <summary>El inicio real de la sesión que trae el token (claim sesion_inicio), o null si falta o no es una fecha válida.</summary>
    private static DateTime? InicioDeLaSesion(System.Security.Claims.ClaimsPrincipal usuario) =>
        long.TryParse(usuario.FindFirst(NombresDeClaims.SesionInicio)?.Value, out var segundos)
        && segundos is >= 0 and <= 253_402_300_799
            ? DateTimeOffset.FromUnixTimeSeconds(segundos).UtcDateTime
            : null;

    [HttpGet("me")]
    [Authorize]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)] // datos personales
    [ProducesResponseType(typeof(PerfilDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public ActionResult<PerfilDto> Me() =>
        Ok(new PerfilDto(
            User.ObtenerUsuarioId(),
            User.FindFirst(JwtRegisteredClaimNames.Name)?.Value ?? string.Empty,
            User.FindFirst(JwtRegisteredClaimNames.Email)?.Value ?? string.Empty,
            User.ObtenerRol().ToString()));
}
