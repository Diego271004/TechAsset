using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using TechAsset.Application.Common;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

/// <summary>
/// Levanta la API completa en memoria contra la base de pruebas real (rol techasset_app) con los datos de 05_datos_prueba.sql.
/// - Entorno «Testing»: en Development la API cargaría los user-secrets reales del equipo.
/// - El rate limiter particiona por IP y en TestServer todas las peticiones comparten partición: cada prueba crea su propia
///   instancia para no superar los 5 logins por minuto sin querer.
/// - Los tokens de las pruebas de autorización se emiten con el generador real, sin pasar por el login.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string OrigenPermitido = "http://localhost:5180";

    private readonly string _claveJwt = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
    private readonly IUsuarioRepository? _usuariosPropios;

    public ApiFactory(IUsuarioRepository? usuariosPropios = null)
    {
        _usuariosPropios = usuariosPropios;
    }

    public static string Clave => EntornoBd.ClavePrueba ?? "sin-base-de-pruebas";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:TechAssetDB",
            EntornoBd.Aplicacion ?? "Host=servidor-inexistente;Database=TechAssetTest;Username=prueba;Password=prueba");
        builder.UseSetting("Jwt:Key", _claveJwt);
        builder.UseSetting("Jwt:Issuer", "TechAsset.API");
        builder.UseSetting("Jwt:Audience", "TechAsset.Frontend");
        builder.UseSetting("Jwt:MinutosExpiracion", "60");
        builder.UseSetting("Jwt:MinutosMaximosSesion", "720");
        builder.UseSetting("Autenticacion:DominioInstitucional", "innovatech.com.pe");
        builder.UseSetting("Cors:OrigenesPermitidos:0", OrigenPermitido);

        // Sin registros en la salida de las pruebas (el 500 provocado es esperado).
        builder.ConfigureLogging(registro => registro.ClearProviders());

        if (_usuariosPropios is not null)
        {
            builder.ConfigureTestServices(servicios =>
            {
                servicios.RemoveAll<IUsuarioRepository>();
                servicios.AddScoped(_ => _usuariosPropios);
            });
        }
    }

    /// <summary>Un usuario sembrado por 05_datos_prueba.sql (administrador, responsable, colaborador o deshabilitado).</summary>
    public async Task<Usuario> UsuarioAsync(string correo)
    {
        using var alcance = Services.CreateScope();
        return (await alcance.ServiceProvider.GetRequiredService<IUsuarioRepository>().ObtenerPorCorreoAsync(correo, CancellationToken.None))
            ?? throw new InvalidOperationException($"No existe {correo}: ejecute los scripts 00 a 05.");
    }

    /// <summary>Cliente con el token de <paramref name="usuario"/>, o sin sesión si es null.</summary>
    public HttpClient CrearCliente(Usuario? usuario = null)
    {
        var cliente = CreateClient();
        if (usuario is not null)
        {
            var (token, _) = Services.GetRequiredService<ITokenGenerator>().Generar(usuario);
            cliente.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }
        return cliente;
    }

    public async Task<HttpClient> ClienteComoAsync(string correo) => CrearCliente(await UsuarioAsync(correo));

    /// <summary>
    /// Un token firmado con la clave de esta API pero con los datos que la prueba elige. El generador real nunca emite un token ya
    /// vencido, ni sin el inicio de la sesión, ni con un rol que no es el de la base: así se prueba cómo responde la API a cada uno.
    /// </summary>
    public string EmitirToken(Usuario usuario, DateTime desde, DateTime hasta, DateTime? inicioDeSesion, string? rol = null)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, usuario.Correo),
            new(JwtRegisteredClaimNames.Name, usuario.NombreCompleto),
            new(NombresDeClaims.Rol, rol ?? usuario.Rol.ToString()),
        };
        if (inicioDeSesion is not null)
        {
            claims.Add(new Claim(
                NombresDeClaims.SesionInicio,
                new DateTimeOffset(inicioDeSesion.Value).ToUnixTimeSeconds().ToString(),
                ClaimValueTypes.Integer64));
        }

        var credenciales = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_claveJwt)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken("TechAsset.API", "TechAsset.Frontend", claims, desde, hasta, credenciales);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    /// <summary>Cliente que envía exactamente este token.</summary>
    public HttpClient CrearClienteConToken(string token)
    {
        var cliente = CreateClient();
        cliente.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return cliente;
    }
}
