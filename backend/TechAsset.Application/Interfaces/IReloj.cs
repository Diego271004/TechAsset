namespace TechAsset.Application.Interfaces;

/// <summary>«Hoy» y «ahora» como dependencia: la fecha de Lima (S-19) no se puede probar si se lee el reloj directamente.</summary>
public interface IReloj
{
    DateOnly Hoy { get; }
    DateTimeOffset Ahora { get; }
}
