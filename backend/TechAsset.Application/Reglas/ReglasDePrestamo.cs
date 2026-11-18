using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Reglas;

/// <summary>RN-01: un equipo solo puede tener un préstamo activo.</summary>
public sealed class ReglaEquipoSinPrestamoActivo : IReglaPrestamo
{
    public string Codigo => CodigosRegla.Rn01;

    public ResultadoRegla Evaluar(ContextoPrestamo contexto) =>
        contexto.ExistePrestamoActivoDelEquipo || contexto.Equipo.Estado == EstadoEquipo.Prestado
            ? ResultadoRegla.Incumple(MensajesValidacion.EquipoYaPrestado)
            : ResultadoRegla.Cumplida;
}

/// <summary>RN-02: no se presta un equipo en mantenimiento.</summary>
public sealed class ReglaEquipoNoEnMantenimiento : IReglaPrestamo
{
    public string Codigo => CodigosRegla.Rn02;

    public ResultadoRegla Evaluar(ContextoPrestamo contexto) =>
        contexto.Equipo.Estado == EstadoEquipo.Mantenimiento
            ? ResultadoRegla.Incumple(MensajesValidacion.EquipoEnMantenimiento)
            : ResultadoRegla.Cumplida;
}

/// <summary>RN-03: no se presta un equipo dado de baja.</summary>
public sealed class ReglaEquipoNoDadoDeBaja : IReglaPrestamo
{
    public string Codigo => CodigosRegla.Rn03;

    public ResultadoRegla Evaluar(ContextoPrestamo contexto) =>
        contexto.Equipo.Estado == EstadoEquipo.Baja
            ? ResultadoRegla.Incumple(MensajesValidacion.EquipoDadoDeBaja)
            : ResultadoRegla.Cumplida;
}

/// <summary>RN-04: la fecha de devolución es estrictamente posterior a la fecha de préstamo.</summary>
public sealed class ReglaFechaDevolucionPosterior : IReglaPrestamo
{
    public string Codigo => CodigosRegla.Rn04;

    public ResultadoRegla Evaluar(ContextoPrestamo contexto) =>
        contexto.Prestamo.FechaDevolucion <= contexto.Prestamo.FechaPrestamo
            ? ResultadoRegla.Incumple(MensajesValidacion.FechaDevolucionNoPosterior)
            : ResultadoRegla.Cumplida;
}
