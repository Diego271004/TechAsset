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

    /// <summary>
    /// Un préstamo que cambia de estado casi siempre arrastra a su equipo: registra los dos movimientos juntos. El estado
    /// nuevo de cada uno se lee de la entidad ya modificada; los anteriores los trae quien llama.
    /// </summary>
    public void RegistrarPrestamoYEquipo(
        Guid actorId, Prestamo prestamo, string accionPrestamo, string? prestamoAnterior,
        Equipo equipo, string accionEquipo, string equipoAnterior)
    {
        Registrar(
            actorId, EntidadMovimiento.Prestamo, prestamo.Id, accionPrestamo, prestamoAnterior, prestamo.Estado.ToString(),
            equipo.CodigoPatrimonial);
        Registrar(
            actorId, EntidadMovimiento.Equipo, equipo.Id, accionEquipo, equipoAnterior, equipo.Estado.ToString(), equipo.CodigoPatrimonial);
    }

    public void Registrar(
        Guid actorId, EntidadMovimiento entidad, Guid entidadId, string accion,
        string? estadoAnterior = null, string? estadoNuevo = null, string? detalle = null) =>
        _movimientos.Agregar(
            Movimiento.Registrar(_reloj.Ahora, actorId, entidad, entidadId, accion, estadoAnterior, estadoNuevo, detalle));
}
