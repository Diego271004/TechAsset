using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Entities;

/// <summary>
/// Préstamo de un equipo. Campos del caso: UsuarioId (quien recibe el equipo: el «responsable» de RN-05), EquipoId,
/// FechaPrestamo, FechaDevolucion (la prevista, RN-04) y Observacion. Adicionales: Estado, FechaDevolucionReal,
/// AprobadoPorId (solo auditoría) y CreadoEn. Solo cambia por <see cref="Aprobar"/>, <see cref="Rechazar"/> y <see cref="Devolver"/>.
/// </summary>
public sealed class Prestamo
{
    public const int LongitudObservacion = 500;

    private Prestamo()
    {
    }

    public Guid Id { get; private set; }
    public Guid UsuarioId { get; private set; }
    public Guid EquipoId { get; private set; }
    public DateOnly FechaPrestamo { get; private set; }
    public DateOnly FechaDevolucion { get; private set; }
    public string? Observacion { get; private set; }
    public EstadoPrestamo Estado { get; private set; }
    public DateOnly? FechaDevolucionReal { get; private set; }
    public Guid? AprobadoPorId { get; private set; }
    public DateTimeOffset CreadoEn { get; private set; }

    /// <summary>La solicitud del Colaborador: queda Pendiente hasta que el Responsable la decida.</summary>
    public static Prestamo Solicitar(
        Guid usuarioId, Guid equipoId, DateOnly fechaPrestamo, DateOnly fechaDevolucion, DateOnly hoy, DateTimeOffset ahora)
    {
        if (usuarioId == Guid.Empty)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn05, "Todo préstamo debe registrar a la persona que recibe el equipo.");
        }
        if (equipoId == Guid.Empty)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, MensajesValidacion.EquipoVacio);
        }
        if (fechaPrestamo < hoy)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, MensajesValidacion.FechaPrestamoPasada);
        }
        ExigirDevolucionPosterior(fechaPrestamo, fechaDevolucion);

        return new Prestamo
        {
            Id = Guid.NewGuid(),
            UsuarioId = usuarioId,
            EquipoId = equipoId,
            FechaPrestamo = fechaPrestamo,
            FechaDevolucion = fechaDevolucion,
            Estado = EstadoPrestamo.Pendiente,
            CreadoEn = ahora,
        };
    }

    /// <summary>
    /// S-31: el Responsable registra el préstamo a nombre de un colaborador y queda Activo de una vez, con el propio Responsable
    /// como aprobador. Pasa por las mismas validaciones y reglas que solicitar y aprobar (RN-01 a RN-04 en el Domain).
    /// </summary>
    public static Prestamo RegistrarDirecto(
        Guid usuarioId, Guid equipoId, DateOnly fechaPrestamo, DateOnly fechaDevolucion, Guid responsableId, Equipo equipo,
        DateOnly hoy, DateTimeOffset ahora)
    {
        ArgumentNullException.ThrowIfNull(equipo);
        var prestamo = Solicitar(usuarioId, equipoId, fechaPrestamo, fechaDevolucion, hoy, ahora);
        prestamo.Aprobar(responsableId, equipo);
        return prestamo;
    }

    /// <summary>Pasa a Activo y deja el equipo Prestado (el equipo aplica RN-01, RN-02 y RN-03).</summary>
    public void Aprobar(Guid aprobadorId, Equipo equipo)
    {
        ArgumentNullException.ThrowIfNull(equipo);
        ExigirPendiente();
        ExigirEquipo(equipo);
        ExigirDevolucionPosterior(FechaPrestamo, FechaDevolucion);

        equipo.MarcarPrestado();
        Estado = EstadoPrestamo.Activo;
        AprobadoPorId = aprobadorId;
    }

    /// <param name="motivo">Opcional (S-18): se guarda en la observación.</param>
    public void Rechazar(Guid aprobadorId, string? motivo)
    {
        ExigirPendiente();
        var texto = (motivo ?? string.Empty).Trim();
        if (texto.Length > LongitudObservacion)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, MensajesValidacion.MotivoDemasiadoLargo);
        }
        Observacion = texto.Length == 0 ? null : texto;
        Estado = EstadoPrestamo.Rechazado;
        AprobadoPorId = aprobadorId;
    }

    /// <summary>RN-10: las observaciones son obligatorias. La devolución real puede ser antes de la prevista, nunca antes del préstamo.</summary>
    public void Devolver(DateOnly fechaReal, string? observaciones, Equipo equipo)
    {
        ArgumentNullException.ThrowIfNull(equipo);
        if (Estado != EstadoPrestamo.Activo)
        {
            throw new ReglaDeNegocioException(CodigosRegla.EstadoDePrestamo, MensajesValidacion.PrestamoSoloActivoSeDevuelve);
        }
        ExigirEquipo(equipo);

        var texto = (observaciones ?? string.Empty).Trim();
        if (texto.Length == 0)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn10, MensajesValidacion.ObservacionesVacias);
        }
        if (texto.Length > LongitudObservacion)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, MensajesValidacion.ObservacionesDemasiadoLargas);
        }
        if (fechaReal < FechaPrestamo)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn04, MensajesValidacion.FechaDevolucionRealAnterior);
        }

        equipo.Liberar();
        Observacion = texto;
        FechaDevolucionReal = fechaReal;
        Estado = EstadoPrestamo.Devuelto;
    }

    /// <summary>Un préstamo Activo cuya devolución prevista ya pasó.</summary>
    public bool EstaVencido(DateOnly hoy) => Estado == EstadoPrestamo.Activo && FechaDevolucion < hoy;

    private static void ExigirDevolucionPosterior(DateOnly fechaPrestamo, DateOnly fechaDevolucion)
    {
        if (fechaDevolucion <= fechaPrestamo)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn04, MensajesValidacion.FechaDevolucionNoPosterior);
        }
    }

    private void ExigirPendiente()
    {
        if (Estado != EstadoPrestamo.Pendiente)
        {
            throw new ReglaDeNegocioException(CodigosRegla.EstadoDePrestamo, MensajesValidacion.PrestamoSoloPendientePuedeDecidirse);
        }
    }

    private void ExigirEquipo(Equipo equipo)
    {
        if (equipo.Id != EquipoId)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, MensajesValidacion.PrestamoDeOtroEquipo);
        }
    }
}
