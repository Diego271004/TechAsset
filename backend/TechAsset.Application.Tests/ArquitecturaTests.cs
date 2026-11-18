using System.Reflection;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;

namespace TechAsset.Application.Tests;

/// <summary>Reglas de dependencias entre capas (Clean Architecture): se comprueban sobre las referencias reales de los ensamblados.</summary>
public class ArquitecturaTests
{
    private static string[] NombresReferenciados(Assembly ensamblado) =>
        ensamblado.GetReferencedAssemblies().Select(referencia => referencia.Name ?? string.Empty).ToArray();

    private static readonly Assembly Dominio = typeof(Usuario).Assembly;
    private static readonly Assembly Aplicacion = typeof(IComprobadorSalud).Assembly;

    [Fact]
    public void Application_no_referencia_Infrastructure()
    {
        var referencias = NombresReferenciados(Aplicacion);

        Assert.DoesNotContain("TechAsset.Infrastructure", referencias);
        Assert.DoesNotContain("TechAsset.API", referencias);
    }

    [Fact]
    public void Application_depende_de_Domain()
    {
        Assert.Contains("TechAsset.Domain", NombresReferenciados(Aplicacion));
    }

    [Fact]
    public void Domain_no_referencia_otras_capas()
    {
        var referencias = NombresReferenciados(Dominio);

        Assert.DoesNotContain(referencias, nombre => nombre.StartsWith("TechAsset.", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("Microsoft.EntityFrameworkCore")]
    [InlineData("Npgsql")]
    [InlineData("FluentValidation")]
    [InlineData("Microsoft.AspNetCore")]
    public void Domain_no_depende_de_librerias_externas_de_infraestructura(string prefijo)
    {
        var referencias = NombresReferenciados(Dominio);

        Assert.DoesNotContain(referencias, nombre => nombre.StartsWith(prefijo, StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("Microsoft.EntityFrameworkCore")]
    [InlineData("Npgsql")]
    [InlineData("Microsoft.AspNetCore")]
    [InlineData("BCrypt")]
    [InlineData("System.IdentityModel.Tokens.Jwt")]
    public void Application_no_depende_de_tecnologias_de_Infrastructure_ni_de_la_API(string prefijo)
    {
        var referencias = NombresReferenciados(Aplicacion);

        Assert.DoesNotContain(referencias, nombre => nombre.StartsWith(prefijo, StringComparison.Ordinal));
    }

    [Fact]
    public void Las_entidades_del_Domain_no_llevan_atributos_de_EF_ni_de_serializacion()
    {
        var atributos = Dominio.GetTypes()
            .SelectMany(tipo => tipo.GetCustomAttributes(inherit: false).Concat(
                tipo.GetProperties().SelectMany(propiedad => propiedad.GetCustomAttributes(inherit: false))))
            .Select(atributo => atributo.GetType().Namespace ?? string.Empty)
            .Where(espacio => espacio.StartsWith("System.ComponentModel.DataAnnotations", StringComparison.Ordinal)
                           || espacio.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal)
                           || espacio.StartsWith("System.Text.Json", StringComparison.Ordinal))
            .ToList();

        Assert.Empty(atributos);
    }

    [Fact]
    public void Los_servicios_de_Application_dependen_de_interfaces_y_no_de_clases_concretas_de_Infrastructure()
    {
        var tiposConcretosInyectados = Aplicacion.GetTypes()
            .Where(tipo => tipo.Namespace == "TechAsset.Application.Services" && tipo.IsClass && !tipo.IsNested)
            .SelectMany(tipo => tipo.GetConstructors())
            .SelectMany(constructor => constructor.GetParameters())
            .Select(parametro => parametro.ParameterType)
            .Where(tipo => tipo.IsClass && tipo.Namespace?.StartsWith("TechAsset.Infrastructure", StringComparison.Ordinal) == true)
            .ToList();

        Assert.Empty(tiposConcretosInyectados);
    }

    [Fact]
    public void Cada_servicio_y_puerto_de_Application_es_una_interfaz_que_Infrastructure_o_Application_implementan()
    {
        var puertos = new[]
        {
            typeof(IUsuarioRepository), typeof(IEquipoRepository), typeof(IPrestamoRepository), typeof(IMovimientoRepository),
            typeof(IConsultasRepositorio), typeof(IUnidadDeTrabajo), typeof(IReloj), typeof(IPasswordHasher), typeof(ITokenGenerator),
        };

        Assert.All(puertos, puerto => Assert.True(puerto.IsInterface && puerto.Assembly == Aplicacion));
    }

    [Fact]
    public void El_codigo_de_Application_no_usa_el_espacio_de_nombres_de_Infrastructure()
    {
        var carpetaApplication = LocalizarCarpeta("TechAsset.Application");

        var archivosConUsing = Directory
            .EnumerateFiles(carpetaApplication, "*.cs", SearchOption.AllDirectories)
            .Where(ruta => !ruta.Contains($"{Path.DirectorySeparatorChar}obj{Path.DirectorySeparatorChar}")
                        && !ruta.Contains($"{Path.DirectorySeparatorChar}bin{Path.DirectorySeparatorChar}"))
            .Where(ruta => File.ReadAllText(ruta).Contains("using TechAsset.Infrastructure", StringComparison.Ordinal))
            .ToList();

        Assert.Empty(archivosConUsing);
    }

    [Fact]
    public void Los_controladores_son_delgados_y_no_usan_el_DbContext_ni_los_repositorios()
    {
        var carpetaApi = LocalizarCarpeta("TechAsset.API");

        var infractores = Directory
            .EnumerateFiles(Path.Combine(carpetaApi, "Controllers"), "*.cs")
            .Where(ruta => File.ReadAllText(ruta) is var texto
                && (texto.Contains("DbContext", StringComparison.Ordinal) || texto.Contains("Repositorio", StringComparison.Ordinal)
                    || texto.Contains("Repository", StringComparison.Ordinal)))
            .Select(Path.GetFileName)
            .ToList();

        Assert.Empty(infractores);
    }

    private static string LocalizarCarpeta(string nombre)
    {
        var directorio = new DirectoryInfo(AppContext.BaseDirectory);
        while (directorio is not null)
        {
            var candidata = Path.Combine(directorio.FullName, nombre);
            if (Directory.Exists(candidata))
            {
                return candidata;
            }
            directorio = directorio.Parent;
        }
        throw new DirectoryNotFoundException($"No se encontró la carpeta {nombre}.");
    }
}
