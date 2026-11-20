using System.Runtime.CompilerServices;
using System.Text.Json;
using TechAsset.Infrastructure.Security;

namespace TechAsset.API.Tests;

/// <summary>
/// WCAG 2.2.1 (Tiempo ajustable) pide poder extender el tiempo al menos diez veces. La sesión empieza con <c>MinutosExpiracion</c> y
/// cada renovación suma otros <c>MinutosExpiracion</c>, hasta el tope absoluto <c>MinutosMaximosSesion</c>. Esta prueba falla si la
/// configuración que se entrega deja de permitir esas diez extensiones (por ejemplo, si alguien baja el tope a 480).
/// </summary>
public class ConfiguracionDeSesionTests
{
    public const int ExtensionesMinimas = 10;

    /// <summary>Máximo ≥ 10 × expiración + expiración: la sesión inicial más diez renovaciones caben antes del tope.</summary>
    public static bool PermiteLasExtensionesMinimas(int minutosExpiracion, int minutosMaximos) =>
        minutosMaximos >= ExtensionesMinimas * minutosExpiracion + minutosExpiracion;

    private static string RutaDeAppsettings([CallerFilePath] string estaPrueba = "") =>
        Path.GetFullPath(Path.Combine(Path.GetDirectoryName(estaPrueba)!, "..", "TechAsset.API", "appsettings.json"));

    [Theory]
    [InlineData(60, 720, true)]
    [InlineData(60, 660, true)] // el mínimo exacto: 10 × 60 + 60
    [InlineData(60, 659, false)]
    [InlineData(60, 480, false)] // el valor anterior, que solo daba 7 u 8 extensiones
    [InlineData(30, 330, true)]
    [InlineData(30, 329, false)]
    public void La_formula_exige_maximo_mayor_o_igual_a_diez_veces_la_expiracion_mas_la_expiracion(int expiracion, int maximo, bool esperado)
    {
        Assert.Equal(esperado, PermiteLasExtensionesMinimas(expiracion, maximo));
    }

    [Fact]
    public void La_configuracion_entregada_en_appsettings_permite_al_menos_diez_extensiones()
    {
        using var documento = JsonDocument.Parse(File.ReadAllText(RutaDeAppsettings()));
        var jwt = documento.RootElement.GetProperty("Jwt");
        var expiracion = jwt.GetProperty("MinutosExpiracion").GetInt32();
        var maximo = jwt.GetProperty("MinutosMaximosSesion").GetInt32();

        Assert.True(
            PermiteLasExtensionesMinimas(expiracion, maximo),
            $"MinutosMaximosSesion ({maximo}) debe ser al menos {ExtensionesMinimas} × MinutosExpiracion ({expiracion}) + MinutosExpiracion = " +
            $"{ExtensionesMinimas * expiracion + expiracion}, para que la persona pueda extender su sesión {ExtensionesMinimas} veces (WCAG 2.2.1).");
    }

    [Fact]
    public void Los_valores_por_defecto_del_codigo_tambien_cumplen_la_condicion()
    {
        var porDefecto = new JwtOptions();

        Assert.True(PermiteLasExtensionesMinimas(porDefecto.MinutosExpiracion, porDefecto.MinutosMaximosSesion));
    }
}
