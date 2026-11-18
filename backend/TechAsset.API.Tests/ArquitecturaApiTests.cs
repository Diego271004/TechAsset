namespace TechAsset.API.Tests;

/// <summary>
/// Dependencias hacia adentro en la capa de la API: los controladores y sus extensiones hablan con Application (servicios y DTOs) y
/// nunca con Infrastructure; solo Program.cs, la raíz de composición, une las dos. Se comprueba sobre el código fuente.
/// </summary>
public class ArquitecturaApiTests
{
    private static string CarpetaDeControladores()
    {
        var carpeta = new DirectoryInfo(AppContext.BaseDirectory);
        while (carpeta is not null && !Directory.Exists(Path.Combine(carpeta.FullName, "TechAsset.API", "Controllers")))
        {
            carpeta = carpeta.Parent;
        }
        return Path.Combine(carpeta?.FullName ?? throw new DirectoryNotFoundException("No se encontró backend/TechAsset.API"), "TechAsset.API", "Controllers");
    }

    [Fact]
    public void Los_controladores_no_usan_tipos_de_Infrastructure()
    {
        var archivos = Directory.GetFiles(CarpetaDeControladores(), "*.cs");

        Assert.NotEmpty(archivos);
        Assert.All(archivos, archivo => Assert.DoesNotContain("TechAsset.Infrastructure", File.ReadAllText(archivo)));
    }

    [Fact]
    public void Los_controladores_no_tocan_el_contexto_de_la_base_ni_escriben_SQL()
    {
        var archivos = Directory.GetFiles(CarpetaDeControladores(), "*.cs");

        Assert.All(archivos, archivo =>
        {
            var texto = File.ReadAllText(archivo);
            Assert.DoesNotContain("DbContext", texto);
            Assert.DoesNotContain("Microsoft.EntityFrameworkCore", texto);
            Assert.DoesNotContain("Npgsql", texto);
        });
    }
}
