using TechAsset.Domain.Enums;

namespace TechAsset.Domain.Entities;

/// <summary>Historial de cambios (RF-17). Inmutable: se crea con <see cref="Registrar"/> y no tiene métodos de cambio.</summary>
public sealed class Movimiento
{
    private Movimiento()
    {
    }

    public Guid Id { get; private set; }
    public DateTimeOffset FechaHora { get; private set; }
    public Guid ActorId { get; private set; }
    public EntidadMovimiento Entidad { get; private set; }
    public Guid EntidadId { get; private set; }
    public string Accion { get; private set; } = string.Empty;
    public string? EstadoAnterior { get; private set; }
    public string? EstadoNuevo { get; private set; }
    public string? Detalle { get; private set; }

    public static Movimiento Registrar(
        DateTimeOffset fechaHora, Guid actorId, EntidadMovimiento entidad, Guid entidadId, string accion,
        string? estadoAnterior = null, string? estadoNuevo = null, string? detalle = null)
    {
        if (string.IsNullOrWhiteSpace(accion))
        {
            throw new ArgumentException("El movimiento necesita una acción.", nameof(accion));
        }

        return new Movimiento
        {
            Id = Guid.NewGuid(),
            FechaHora = fechaHora,
            ActorId = actorId,
            Entidad = entidad,
            EntidadId = entidadId,
            Accion = accion,
            EstadoAnterior = estadoAnterior,
            EstadoNuevo = estadoNuevo,
            Detalle = detalle,
        };
    }
}
