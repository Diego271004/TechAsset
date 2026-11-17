using System.Net.Http.Headers;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using TechAsset.Application.Interfaces;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Security;

namespace TechAsset.API.Tests;

/// <summary>
/// Levanta la API en memoria con configuración de prueba y repositorios en memoria (sin base de datos).
/// - Entorno "Testing": en Development la API cargaría los user-secrets reales del equipo.
/// - El rate limiter particiona por IP y en TestServer todas las peticiones comparten partición:
///   cada prueba crea su propia instancia para no superar los 5 logins por minuto sin querer.
/// - Los tokens de las pruebas de autorización se emiten con el generador real, sin pasar por el login.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string Clave = "Clave#123";
    public const string OrigenPermitido = "http://localhost:5180";

    private readonly string _claveJwt = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
    private readonly IUsuarioRepository? _usuariosPropios;

    public FakeUsuarioRepository Usuarios { get; } = new();

    public Usuario Administrador { get; }
    public Usuario Colaborador { get; }
    public Usuario Responsable { get; }
    public Usuario Inactivo { get; }

    public ApiFactory(IUsuarioRepository? usuariosPropios = null)
    {
        _usuariosPropios = usuariosPropios;
        var hash = new BCryptPasswordHasher().Hash(Clave);
        Administrador = Usuarios.Agregar("carla.rojas@innovatech.com.pe", RolUsuario.Administrador, hash: hash);
        Colaborador = Usuarios.Agregar("ana.torres@innovatech.com.pe", RolUsuario.Colaborador, hash: hash);
        Responsable = Usuarios.Agregar("mario.huaman@innovatech.com.pe", RolUsuario.ResponsableTecnologia, hash: hash);
        Inactivo = Usuarios.Agregar("luis.quispe@innovatech.com.pe", RolUsuario.Colaborador, activo: false, hash: hash);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:TechAssetDB",
            "Host=servidor-inexistente;Database=TechAssetTest;Username=prueba;Password=prueba");
        builder.UseSetting("Jwt:Key", _claveJwt);
        builder.UseSetting("Jwt:Issuer", "TechAsset.API");
        builder.UseSetting("Jwt:Audience", "TechAsset.Frontend");
        builder.UseSetting("Jwt:MinutosExpiracion", "60");
        builder.UseSetting("Autenticacion:DominioInstitucional", "innovatech.com.pe");
        builder.UseSetting("Cors:OrigenesPermitidos:0", OrigenPermitido);

        // Sin registros en la salida de las pruebas (el 500 provocado es esperado).
        builder.ConfigureLogging(registro => registro.ClearProviders());

        builder.ConfigureTestServices(servicios =>
        {
            servicios.RemoveAll<IUsuarioRepository>();
            servicios.AddSingleton(_usuariosPropios ?? Usuarios);
            servicios.AddSingleton<IUsuarioRepository>(proveedor => _usuariosPropios ?? Usuarios);
        });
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
}
