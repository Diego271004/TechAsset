using TechAsset.Application.Interfaces;

namespace TechAsset.Infrastructure.Persistence;

/// <summary>«Hoy» es la fecha de Lima (America/Lima, S-19); «ahora» es un instante en UTC.</summary>
public sealed class RelojLima : IReloj
{
    private static readonly TimeZoneInfo Lima = TimeZoneInfo.FindSystemTimeZoneById("America/Lima");

    private readonly TimeProvider _tiempo;

    public RelojLima(TimeProvider tiempo) => _tiempo = tiempo;

    public DateTimeOffset Ahora => _tiempo.GetUtcNow();

    public DateOnly Hoy => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(_tiempo.GetUtcNow(), Lima).DateTime);

    /// <summary>
    /// Instante (en UTC, como lo exige timestamptz en Npgsql) en que empieza el día <paramref name="fecha"/> en Lima.
    /// Los filtros por fecha usan el día de Lima, el mismo que muestra la pantalla, y no el día UTC.
    /// </summary>
    public static DateTimeOffset InicioDelDia(DateOnly fecha)
    {
        var medianoche = fecha.ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);
        return new DateTimeOffset(medianoche, Lima.GetUtcOffset(medianoche)).ToUniversalTime();
    }
}
