using System.Linq.Expressions;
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
    public SolicitarPrestamoValidator(IReloj reloj) =>
        ReglasDePrestamo.Aplicar(this, reloj, x => x.EquipoId, x => x.FechaPrestamo, x => x.FechaDevolucion);
}

/// <summary>S-31: lo mismo que la solicitud, más el colaborador que recibe el equipo.</summary>
public sealed class RegistrarPrestamoDirectoValidator : AbstractValidator<RegistrarPrestamoDirectoDto>
{
    public RegistrarPrestamoDirectoValidator(IReloj reloj)
    {
        RuleFor(x => x.UsuarioId)
            .Must(id => id is { } valor && valor != Guid.Empty).WithMessage(MensajesValidacion.ColaboradorVacio)
            .OverridePropertyName(CamposFormulario.UsuarioId);
        ReglasDePrestamo.Aplicar(this, reloj, x => x.EquipoId, x => x.FechaPrestamo, x => x.FechaDevolucion);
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

/// <summary>RN-10: las observaciones son obligatorias al devolver. La fecha real también, y no puede ser futura.</summary>
public sealed class DevolverPrestamoValidator : AbstractValidator<DevolverPrestamoDto>
{
    public DevolverPrestamoValidator(IReloj reloj)
    {
        RuleFor(x => x.FechaDevolucionReal)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage(MensajesValidacion.FechaDevolucionVacia)
            .Must(fecha => fecha <= reloj.Hoy).WithMessage(MensajesValidacion.FechaDevolucionRealFutura)
            .OverridePropertyName(CamposFormulario.FechaDevolucionReal);
        RuleFor(x => x.Observaciones)
            .TextoObligatorio(Prestamo.LongitudObservacion, MensajesValidacion.ObservacionesVacias, MensajesValidacion.ObservacionesDemasiadoLargas)
            .OverridePropertyName(CamposFormulario.Observaciones);
    }
}

/// <summary>Equipo y fechas de un préstamo nuevo, definidos una sola vez para la solicitud y el registro directo.</summary>
internal static class ReglasDePrestamo
{
    public static void Aplicar<T>(
        AbstractValidator<T> validador,
        IReloj reloj,
        Expression<Func<T, Guid?>> equipoId,
        Expression<Func<T, DateOnly?>> fechaPrestamo,
        Expression<Func<T, DateOnly?>> fechaDevolucion)
    {
        var prestamo = fechaPrestamo.Compile();
        validador.RuleFor(equipoId)
            .Must(id => id is { } valor && valor != Guid.Empty).WithMessage(MensajesValidacion.EquipoVacio)
            .OverridePropertyName(CamposFormulario.EquipoId);

        validador.RuleFor(fechaPrestamo)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage(MensajesValidacion.FechaPrestamoVacia)
            .Must(fecha => fecha >= reloj.Hoy).WithMessage(MensajesValidacion.FechaPrestamoPasada)
            .OverridePropertyName(CamposFormulario.FechaPrestamo);

        validador.RuleFor(fechaDevolucion)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage(MensajesValidacion.FechaDevolucionVacia)
            .Must((dto, fecha) => prestamo(dto) is null || fecha > prestamo(dto)).WithMessage(MensajesValidacion.FechaDevolucionNoPosterior)
            .OverridePropertyName(CamposFormulario.FechaDevolucion);
    }
}
