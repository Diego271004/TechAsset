using FluentValidation;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;

namespace TechAsset.Application.Validators;

/// <summary>Solicitud del Colaborador: equipo, fecha de préstamo (desde hoy) y devolución posterior (RN-04).</summary>
public sealed class SolicitarPrestamoValidator : AbstractValidator<SolicitarPrestamoDto>
{
    public SolicitarPrestamoValidator(IReloj reloj)
    {
        RuleFor(x => x.EquipoId)
            .Must(id => id is { } valor && valor != Guid.Empty).WithMessage(MensajesValidacion.EquipoVacio)
            .OverridePropertyName(CamposFormulario.EquipoId);

        RuleFor(x => x.FechaPrestamo)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage(MensajesValidacion.FechaPrestamoVacia)
            .Must(fecha => fecha >= reloj.Hoy).WithMessage(MensajesValidacion.FechaPrestamoPasada)
            .OverridePropertyName(CamposFormulario.FechaPrestamo);

        RuleFor(x => x.FechaDevolucion)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage(MensajesValidacion.FechaDevolucionVacia)
            .Must((dto, fecha) => dto.FechaPrestamo is null || fecha > dto.FechaPrestamo)
                .WithMessage(MensajesValidacion.FechaDevolucionNoPosterior)
            .OverridePropertyName(CamposFormulario.FechaDevolucion);
    }
}

public sealed class RechazarPrestamoValidator : AbstractValidator<RechazarPrestamoDto>
{
    public RechazarPrestamoValidator()
    {
        RuleFor(x => x.Motivo)
            .TextoOpcional(Prestamo.LongitudObservacion, MensajesValidacion.MotivoDemasiadoLargo)
            .OverridePropertyName(CamposFormulario.Motivo);
    }
}

/// <summary>RN-10: las observaciones son obligatorias al devolver.</summary>
public sealed class DevolverPrestamoValidator : AbstractValidator<DevolverPrestamoDto>
{
    public DevolverPrestamoValidator()
    {
        RuleFor(x => x.Observaciones)
            .TextoObligatorio(Prestamo.LongitudObservacion, MensajesValidacion.ObservacionesVacias, MensajesValidacion.ObservacionesDemasiadoLargas)
            .OverridePropertyName(CamposFormulario.Observaciones);
    }
}
