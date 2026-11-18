using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using TechAsset.Application;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>
/// Las pruebas con base de datos real leen sus cadenas de conexión de variables de entorno (nunca de archivos):
/// TECHASSET_TEST_DB (rol techasset_app, el mismo de la API), TECHASSET_TEST_DB_ADMIN (solo para consultar y limpiar lo que crean
/// las pruebas) y TECHASSET_TEST_PASSWORD (la clave de prueba de 05_datos_prueba.sql). La base se crea con los scripts de database/.
/// </summary>
public static class EntornoBd
{
    public const string VariableAplicacion = "TECHASSET_TEST_DB";
    public const string VariableAdmin = "TECHASSET_TEST_DB_ADMIN";
    public const string VariableClavePrueba = "TECHASSET_TEST_PASSWORD";

    public static string? Aplicacion => Environment.GetEnvironmentVariable(VariableAplicacion);
    public static string? Admin => Environment.GetEnvironmentVariable(VariableAdmin);
    public static string? ClavePrueba => Environment.GetEnvironmentVariable(VariableClavePrueba);

    public static bool Disponible => Aplicacion is not null && Admin is not null && ClavePrueba is not null;

    public static string MotivoDeOmision =>
        $"Sin base de pruebas: defina {VariableAplicacion}, {VariableAdmin} y {VariableClavePrueba}.";

    public static string AplicacionObligatoria =>
        Aplicacion ?? throw new InvalidOperationException($"Falta la variable de entorno {VariableAplicacion}.");

    private static string AdminObligatoria =>
        Admin ?? throw new InvalidOperationException($"Falta la variable de entorno {VariableAdmin}.");

    public static async Task EjecutarComoAdminAsync(string sql)
    {
        await using var conexion = new NpgsqlConnection(AdminObligatoria);
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexion);
        await comando.ExecuteNonQueryAsync();
    }

    /// <summary>Resultado de una consulta SQL directa (con la conexión de administración): la «verdad» contra la que se comparan los reportes.</summary>
    public static async Task<List<object?[]>> ConsultarComoAdminAsync(string sql)
    {
        await using var conexion = new NpgsqlConnection(AdminObligatoria);
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexion);
        await using var lector = await comando.ExecuteReaderAsync();
        var filas = new List<object?[]>();
        while (await lector.ReadAsync())
        {
            var fila = new object?[lector.FieldCount];
            lector.GetValues(fila!);
            filas.Add(fila.Select(valor => valor is DBNull ? null : valor).ToArray());
        }
        return filas;
    }

    public static async Task<long> ContarAsync(string sql) => Convert.ToInt64((await ConsultarComoAdminAsync(sql))[0][0]);

    /// <summary>El sistema real (Application + Infrastructure) conectado a la base de pruebas, para ejercitar la inyección de dependencias.</summary>
    public static ServiceProvider CrearServicios()
    {
        var configuracion = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:TechAssetDB"] = AplicacionObligatoria,
            ["Jwt:Key"] = new string('k', 64),
            ["Jwt:Issuer"] = "TechAsset.API",
            ["Jwt:Audience"] = "TechAsset.Frontend",
            ["Jwt:MinutosExpiracion"] = "60",
        }).Build();
        var servicios = new ServiceCollection();
        servicios.AgregarAplicacion();
        servicios.AgregarInfraestructura(configuracion);
        return servicios.BuildServiceProvider();
    }

    /// <summary>Carga un usuario sembrado por 05_datos_prueba.sql.</summary>
    public static async Task<Usuario> UsuarioSembradoAsync(IServiceProvider servicios, string correo)
    {
        using var alcance = servicios.CreateScope();
        return (await alcance.ServiceProvider.GetRequiredService<IUsuarioRepository>().ObtenerPorCorreoAsync(correo, CancellationToken.None))
            ?? throw new InvalidOperationException($"No existe el usuario sembrado {correo}: ejecute los scripts 00 a 05.");
    }

    public static Application.Common.Actor ComoActor(Usuario usuario) => new(usuario.Id, usuario.Rol);

    public const string Administrador = "carla.rojas@innovatech.com.pe";
    public const string Responsable = "mario.huaman@innovatech.com.pe";
    public const string Colaborador = "ana.torres@innovatech.com.pe";
    public const string Deshabilitado = "miguel.soto@innovatech.com.pe";
}

/// <summary>[Fact] que se omite, diciéndolo, si no hay base de datos de pruebas configurada.</summary>
public sealed class FactBdAttribute : FactAttribute
{
    public FactBdAttribute()
    {
        if (!EntornoBd.Disponible)
        {
            Skip = EntornoBd.MotivoDeOmision;
        }
    }
}

/// <summary>[Theory] que se omite, diciéndolo, si no hay base de datos de pruebas configurada.</summary>
public sealed class TheoryBdAttribute : TheoryAttribute
{
    public TheoryBdAttribute()
    {
        if (!EntornoBd.Disponible)
        {
            Skip = EntornoBd.MotivoDeOmision;
        }
    }
}

/// <summary>Las pruebas con base de datos de un ensamblado corren una a la vez (comparten filas y cuentas).</summary>
[CollectionDefinition(Nombre)]
public sealed class ColeccionBd
{
    public const string Nombre = "BD";
}
