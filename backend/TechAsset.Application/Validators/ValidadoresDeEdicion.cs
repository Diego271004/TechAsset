using System.Linq.Expressions;
using FluentValidation;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;

namespace TechAsset.Application.Validators;

public sealed class ActualizarUsuarioValidator : AbstractValidator<ActualizarUsuarioDto>
{
    public ActualizarUsuarioValidator()
    {
        RuleFor(x => x.Nombres)
            .TextoObligatorio(Usuario.LongitudNombres, MensajesValidacion.NombresVacios, MensajesValidacion.NombresDemasiadoLargos)
            .OverridePropertyName(CamposFormulario.Nombres);
        RuleFor(x => x.Apellidos)
            .TextoObligatorio(Usuario.LongitudApellidos, MensajesValidacion.ApellidosVacios, MensajesValidacion.ApellidosDemasiadoLargos)
            .OverridePropertyName(CamposFormulario.Apellidos);
        RuleFor(x => x.Area)
            .TextoObligatorio(Usuario.LongitudArea, MensajesValidacion.AreaVacia, MensajesValidacion.AreaDemasiadoLarga)
            .OverridePropertyName(CamposFormulario.Area);
        RuleFor(x => x.Rol)
            .ValorDeLista(rol => TextosDominio.TryRol(rol, out _), MensajesValidacion.RolVacio, MensajesValidacion.RolInvalido)
            .OverridePropertyName(CamposFormulario.Rol);
    }
}

public sealed class CambiarEstadoUsuarioValidator : AbstractValidator<CambiarEstadoUsuarioDto>
{
    public CambiarEstadoUsuarioValidator()
    {
        RuleFor(x => x.Habilitado)
            .NotNull().WithMessage(MensajesValidacion.EstadoUsuarioVacio)
            .OverridePropertyName(CamposFormulario.Habilitado);
    }
}

public sealed class CrearEquipoValidator : AbstractValidator<CrearEquipoDto>
{
    /// <summary>Espera el código ya normalizado (mayúsculas, sin espacios en los extremos).</summary>
    public CrearEquipoValidator()
    {
        RuleFor(x => x.CodigoPatrimonial)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage(MensajesValidacion.CodigoPatrimonialVacio)
            .Must(CodigoPatrimonial.EsValido).WithMessage(MensajesValidacion.CodigoPatrimonialInvalido)
            .OverridePropertyName(CamposFormulario.CodigoPatrimonial);
        ReglasDeEquipo.Aplicar(this, x => x.Nombre, x => x.Categoria, x => x.Marca);
    }
}

public sealed class ActualizarEquipoValidator : AbstractValidator<ActualizarEquipoDto>
{
    public ActualizarEquipoValidator() => ReglasDeEquipo.Aplicar(this, x => x.Nombre, x => x.Categoria, x => x.Marca);
}

public sealed class CambiarEstadoEquipoValidator : AbstractValidator<CambiarEstadoEquipoDto>
{
    public CambiarEstadoEquipoValidator()
    {
        RuleFor(x => x.Estado)
            .ValorDeLista(estado => TextosDominio.TryEstadoEquipo(estado, out _),
                MensajesValidacion.EstadoEquipoVacio, MensajesValidacion.EstadoEquipoInvalido)
            .OverridePropertyName(CamposFormulario.Estado);
    }
}

/// <summary>Los tres campos que comparten el registro y la edición de un equipo, definidos una sola vez.</summary>
internal static class ReglasDeEquipo
{
    public static void Aplicar<T>(
        AbstractValidator<T> validador,
        Expression<Func<T, string?>> nombre,
        Expression<Func<T, string?>> categoria,
        Expression<Func<T, string?>> marca)
    {
        validador.RuleFor(nombre)
            .TextoObligatorio(Equipo.LongitudNombre, MensajesValidacion.EquipoNombreVacio, MensajesValidacion.EquipoNombreDemasiadoLargo)
            .OverridePropertyName(CamposFormulario.Nombre);
        validador.RuleFor(categoria)
            .ValorDeLista(CategoriasEquipo.EsValida, MensajesValidacion.CategoriaVacia, MensajesValidacion.CategoriaInvalida)
            .OverridePropertyName(CamposFormulario.Categoria);
        validador.RuleFor(marca)
            .TextoObligatorio(Equipo.LongitudMarca, MensajesValidacion.MarcaVacia, MensajesValidacion.MarcaDemasiadoLarga)
            .OverridePropertyName(CamposFormulario.Marca);
    }
}
