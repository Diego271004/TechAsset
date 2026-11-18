using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Services;

/// <summary>
/// Agrega los movimientos del historial (RF-17) al mismo contexto que el cambio de negocio, de modo que se confirman
/// juntos en la misma transacción de <see cref="IUnidadDeTrabajo"/>.
/// </summary>
public sealed class RegistradorDeMovimientos
{
    private readonly IMovimientoRepository _movimientos;
    private readonly IReloj _reloj;

    public RegistradorDeMovimientos(IMovimientoRepository movimientos, IReloj reloj)
    {
        _movimientos = movimientos;
        _reloj = reloj;
    }

    public void Registrar(
        Guid actorId, EntidadMovimiento entidad, Guid entidadId, string accion,
        string? estadoAnterior = null, string? estadoNuevo = null, string? detalle = null) =>
        _movimientos.Agregar(
            Movimiento.Registrar(_reloj.Ahora, actorId, entidad, entidadId, accion, estadoAnterior, estadoNuevo, detalle));
}
