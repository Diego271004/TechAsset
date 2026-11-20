using System.IdentityModel.Tokens.Jwt;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using TechAsset.Application.Common;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Security;

namespace TechAsset.Infrastructure.Tests.Security;

/// <summary>El claim sesion_inicio y el tope absoluto de la sesión (renovar conserva el inicio y nunca lo alarga).</summary>
public class JwtTokenGeneratorRenovarTests
{
    private static readonly DateTimeOffset Ahora = new(2026, 11, 3, 12, 0, 0, 123, TimeSpan.Zero);

    private sealed class Reloj(DateTimeOffset ahora) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => ahora;
    }

    private static JwtTokenGenerator Crear(DateTimeOffset ahora, int minutosExpiracion = 60, int minutosMaximos = 720) => new(
        Options.Create(new JwtOptions
        {
            Issuer = "TechAsset.API",
            Audience = "TechAsset.Frontend",
            Key = new string('k', 64),
            MinutosExpiracion = minutosExpiracion,
            MinutosMaximosSesion = minutosMaximos,
        }),
        new Reloj(ahora));

    private static readonly Usuario Carla =
        Usuario.Crear("Carla", "Rojas", "carla.rojas@innovatech.com.pe", "Gerencia", RolUsuario.Administrador, "$2a$11$hash-de-prueba");

    private static long Inicio(string token) =>
        long.Parse(new JwtSecurityTokenHandler().ReadJwtToken(token).Claims.Single(c => c.Type == NombresDeClaims.SesionInicio).Value);

    [Fact]
    public void El_login_emite_el_claim_sesion_inicio_con_los_segundos_unix_de_ese_momento()
    {
        var (token, _) = Crear(Ahora).Generar(Carla);

        Assert.Equal(new DateTimeOffset(2026, 11, 3, 12, 0, 0, TimeSpan.Zero).ToUnixTimeSeconds(), Inicio(token));
    }

    [Fact]
    public void Renovar_conserva_el_inicio_original_y_no_lo_reinicia()
    {
        var inicio = new DateTime(2026, 11, 3, 9, 0, 0, DateTimeKind.Utc);

        var (token, _) = Crear(Ahora).Generar(Carla, inicio);

        Assert.Equal(new DateTimeOffset(inicio).ToUnixTimeSeconds(), Inicio(token));
    }

    [Fact]
    public void Una_renovacion_lejos_del_limite_dura_los_minutos_normales()
    {
        var (_, expiraEn) = Crear(Ahora, minutosExpiracion: 60).Generar(Carla, Ahora.UtcDateTime.AddMinutes(-100));

        Assert.Equal(new DateTime(2026, 11, 3, 13, 0, 0, DateTimeKind.Utc), expiraEn);
    }

    [Fact]
    public void Una_renovacion_cerca_del_limite_vence_en_el_limite_y_no_mas_tarde()
    {
        // Inicio hace 710 minutos: faltan 10 para las 12 horas, aunque la expiración normal sería a los 60.
        var inicio = Ahora.UtcDateTime.AddMinutes(-710);

        var (token, expiraEn) = Crear(Ahora, minutosExpiracion: 60, minutosMaximos: 720).Generar(Carla, inicio);

        var limite = new DateTime(inicio.Ticks - inicio.Ticks % TimeSpan.TicksPerSecond, DateTimeKind.Utc).AddMinutes(720);
        Assert.Equal(limite, expiraEn);
        Assert.Equal(limite, new JwtSecurityTokenHandler().ReadJwtToken(token).ValidTo);
    }

    [Fact]
    public void La_duracion_maxima_sale_de_la_configuracion()
    {
        Assert.Equal(TimeSpan.FromMinutes(720), Crear(Ahora).DuracionMaximaDeSesion);
        Assert.Equal(TimeSpan.FromMinutes(90), Crear(Ahora, minutosMaximos: 90).DuracionMaximaDeSesion);
    }

    [Fact]
    public void Por_defecto_la_sesion_dura_como_maximo_720_minutos()
    {
        Assert.Equal(720, new JwtOptions().MinutosMaximosSesion);
    }

    [Theory]
    [InlineData("60", "30", false)] // el máximo no puede ser menor que la expiración normal
    [InlineData("60", "60", true)]
    [InlineData("60", "480", true)]
    public void La_configuracion_rechaza_un_maximo_menor_que_la_expiracion(string expiracion, string maximo, bool valida)
    {
        var configuracion = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:TechAssetDB"] = "Host=servidor-inexistente;Database=x;Username=x;Password=x",
            ["Jwt:Key"] = new string('k', 64),
            ["Jwt:Issuer"] = "TechAsset.API",
            ["Jwt:Audience"] = "TechAsset.Frontend",
            ["Jwt:MinutosExpiracion"] = expiracion,
            ["Jwt:MinutosMaximosSesion"] = maximo,
        }).Build();
        var servicios = new ServiceCollection();
        servicios.AgregarInfraestructura(configuracion);
        using var proveedor = servicios.BuildServiceProvider();

        var leer = () => proveedor.GetRequiredService<IOptions<JwtOptions>>().Value;

        if (valida)
        {
            Assert.Equal(int.Parse(maximo), leer().MinutosMaximosSesion);
        }
        else
        {
            var error = Assert.Throws<OptionsValidationException>(leer);
            Assert.Contains("MinutosMaximosSesion", error.Message);
        }
    }
}
