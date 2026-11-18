namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>
/// Las pruebas con base real crean filas con marcas reconocibles (correo «tst.&lt;marca&gt;.…», código «TST-&lt;marca&gt;-…») y las borran
/// al terminar, con la conexión de administración (el rol de la aplicación no tiene DELETE). La marca es propia de cada proceso de
/// pruebas: dos ensamblados que corran a la vez no se borran las filas entre sí. Los datos de 05_datos_prueba.sql no se tocan.
/// </summary>
public static class LimpiezaBd
{
    private static readonly string Marca = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();

    public static string PrefijoCorreo => $"tst.{Marca.ToLowerInvariant()}.";

    public static string PrefijoCodigo => $"TST-{Marca}-";

    private static string Sql => $"""
        WITH eq AS (SELECT id FROM equipos WHERE codigo_patrimonial LIKE '{PrefijoCodigo}%'),
             us AS (SELECT id FROM usuarios WHERE correo LIKE '{PrefijoCorreo}%'),
             pr AS (SELECT id FROM prestamos WHERE equipo_id IN (SELECT id FROM eq) OR usuario_id IN (SELECT id FROM us)
                                                OR aprobado_por IN (SELECT id FROM us))
        DELETE FROM movimientos
        WHERE actor_id IN (SELECT id FROM us) OR entidad_id IN (SELECT id FROM eq)
           OR entidad_id IN (SELECT id FROM us) OR entidad_id IN (SELECT id FROM pr);
        DELETE FROM prestamos
        WHERE equipo_id IN (SELECT id FROM equipos WHERE codigo_patrimonial LIKE '{PrefijoCodigo}%')
           OR usuario_id IN (SELECT id FROM usuarios WHERE correo LIKE '{PrefijoCorreo}%')
           OR aprobado_por IN (SELECT id FROM usuarios WHERE correo LIKE '{PrefijoCorreo}%');
        DELETE FROM equipos WHERE codigo_patrimonial LIKE '{PrefijoCodigo}%';
        DELETE FROM usuarios WHERE correo LIKE '{PrefijoCorreo}%';
        """;

    public static Task LimpiarAsync() => EntornoBd.EjecutarComoAdminAsync(Sql);

    public static string CorreoUnico() => PrefijoCorreo + Guid.NewGuid().ToString("N")[..8] + "@innovatech.com.pe";

    public static string CodigoUnico() => PrefijoCodigo + Guid.NewGuid().ToString("N")[..8].ToUpperInvariant();
}
