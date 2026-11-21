using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using TechAsset.Application.Common;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;

namespace TechAsset.Infrastructure.Security;

/// <summary>
/// Emite el JWT de sesión (HMAC-SHA256). Los claims llevan nombre corto para que GET /api/auth/me
/// responda sin consultar la base de datos; el rol viaja en el claim "rol".
/// </summary>
public sealed class JwtTokenGenerator : ITokenGenerator
{
    public const string ClaimRol = NombresDeClaims.Rol;

    private readonly JwtOptions _opciones;
    private readonly TimeProvider _reloj;
    private readonly SigningCredentials _credenciales;

    public JwtTokenGenerator(IOptions<JwtOptions> opciones, TimeProvider reloj)
    {
        _opciones = opciones.Value;
        _reloj = reloj;
        _credenciales = new SigningCredentials(_opciones.ObtenerClaveFirma(), SecurityAlgorithms.HmacSha256);
    }

    public TimeSpan DuracionMaximaDeSesion => TimeSpan.FromMinutes(_opciones.MinutosMaximosSesion);

    public (string token, DateTime expiraEn) Generar(Usuario usuario) =>
        Generar(usuario, _reloj.GetUtcNow().UtcDateTime);

    public (string token, DateTime expiraEn) Generar(Usuario usuario, DateTime inicioDeSesion)
    {
        ArgumentNullException.ThrowIfNull(usuario);

        var ahora = TruncarASegundos(_reloj.GetUtcNow().UtcDateTime);
        var inicio = TruncarASegundos(inicioDeSesion.ToUniversalTime());
        // Nunca después del límite absoluto: así una sesión renovada tampoco puede alargarse más allá de él.
        var expiraEn = Minimo(ahora.AddMinutes(_opciones.MinutosExpiracion), inicio + DuracionMaximaDeSesion);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, usuario.Correo),
            new(JwtRegisteredClaimNames.Name, usuario.NombreCompleto),
            new(ClaimRol, usuario.Rol.ToString()),
            new(NombresDeClaims.SesionInicio, new DateTimeOffset(inicio).ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64),
        };

        var token = new JwtSecurityToken(
            issuer: _opciones.Issuer,
            audience: _opciones.Audience,
            claims: claims,
            notBefore: ahora,
            expires: expiraEn,
            signingCredentials: _credenciales);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiraEn);
    }

    private static DateTime Minimo(DateTime a, DateTime b) => a <= b ? a : b;

    private static DateTime TruncarASegundos(DateTime fecha) =>
        new(fecha.Ticks - fecha.Ticks % TimeSpan.TicksPerSecond, DateTimeKind.Utc);
}
