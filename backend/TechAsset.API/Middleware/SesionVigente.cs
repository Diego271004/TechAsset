using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using TechAsset.API.Contracts;
using TechAsset.Application.Common;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Common;

namespace TechAsset.API.Middleware;

/// <summary>
/// Un JWT es válido mientras no expire, aunque la persona haya sido deshabilitada (RN-09) o le hayan cambiado el rol después de
/// iniciar sesión. Esta comprobación, en cada petición autenticada, consulta al usuario por su clave primaria (un acceso por
/// índice) y rechaza el token si ya no está habilitado o si su rol cambió: la sesión deja de valer de inmediato, no a los 60 minutos.
/// </summary>
public static class SesionVigente
{
    public static async Task ValidarAsync(TokenValidatedContext contexto)
    {
        var principal = contexto.Principal;
        var sujeto = principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        if (!Guid.TryParse(sujeto, out var usuarioId))
        {
            contexto.Fail("Token sin identificador de usuario.");
            return;
        }

        var usuarios = contexto.HttpContext.RequestServices.GetRequiredService<IUsuarioRepository>();
        var usuario = await usuarios.ObtenerPorIdAsync(usuarioId, contexto.HttpContext.RequestAborted);
        if (usuario is not { Habilitado: true } || usuario.Rol.ToString() != principal!.FindFirst(NombresDeClaims.Rol)?.Value)
        {
            contexto.Fail("La sesión ya no es válida.");
        }
    }

    /// <summary>
    /// El 401 de toda ruta protegida (token ausente, inválido, vencido, o de una persona deshabilitada o con otro rol) lleva el cuerpo
    /// { mensaje } de la API, el mismo formato de los demás errores, y no explica por qué falló el token.
    /// </summary>
    public static async Task ResponderNoAutenticadoAsync(JwtBearerChallengeContext contexto)
    {
        contexto.HandleResponse();
        contexto.Response.StatusCode = StatusCodes.Status401Unauthorized;
        contexto.Response.Headers.WWWAuthenticate = JwtBearerDefaults.AuthenticationScheme;
        await contexto.Response.WriteAsJsonAsync(
            new MensajeResponse(MensajesValidacion.SesionTerminada), contexto.HttpContext.RequestAborted);
    }
}
