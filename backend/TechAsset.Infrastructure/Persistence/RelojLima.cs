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
}
