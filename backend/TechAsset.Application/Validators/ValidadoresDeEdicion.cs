using System.Linq.Expressions;
using FluentValidation;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;

namespace TechAsset.Application.Validators;

public sealed class ActualizarUsuarioValidator : AbstractValidator<ActualizarUsuarioDto>
{
    public ActualizarUsuarioValidator() => ReglasDeUsuario.Aplicar(this, x => x.Nombres, x => x.Apellidos, x => x.Area, x => x.Rol);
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

/// <summary>Los cuatro campos que comparten el registro y la edición de un usuario, definidos una sola vez.</summary>
internal static class ReglasDeUsuario
{
    public static void Aplicar<T>(
        AbstractValidator<T> validador,
        Expression<Func<T, string?>> nombres,
        Expression<Func<T, string?>> apellidos,
        Expression<Func<T, string?>> area,
        Expression<Func<T, string?>> rol)
    {
        validador.RuleFor(nombres)
            .TextoObligatorio(Usuario.LongitudNombres, MensajesValidacion.NombresVacios, MensajesValidacion.NombresDemasiadoLargos)
            .ConFormato(FormatosDeTexto.EsNombrePropio, MensajesValidacion.NombresFormatoInvalido)
            .OverridePropertyName(CamposFormulario.Nombres);
        validador.RuleFor(apellidos)
            .TextoObligatorio(Usuario.LongitudApellidos, MensajesValidacion.ApellidosVacios, MensajesValidacion.ApellidosDemasiadoLargos)
            .ConFormato(FormatosDeTexto.EsNombrePropio, MensajesValidacion.ApellidosFormatoInvalido)
            .OverridePropertyName(CamposFormulario.Apellidos);
        validador.RuleFor(area)
            .TextoObligatorio(Usuario.LongitudArea, MensajesValidacion.AreaVacia, MensajesValidacion.AreaDemasiadoLarga)
            .ConFormato(FormatosDeTexto.TieneLetra, MensajesValidacion.AreaFormatoInvalido)
            .OverridePropertyName(CamposFormulario.Area);
        validador.RuleFor(rol)
            .ValorDeLista(r => TextosDominio.TryRol(r, out _), MensajesValidacion.RolVacio, MensajesValidacion.RolInvalido)
            .OverridePropertyName(CamposFormulario.Rol);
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
            .ConFormato(FormatosDeTexto.TieneLetraONumero, MensajesValidacion.EquipoNombreFormatoInvalido)
            .OverridePropertyName(CamposFormulario.Nombre);
        validador.RuleFor(categoria)
            .ValorDeLista(CategoriasEquipo.EsValida, MensajesValidacion.CategoriaVacia, MensajesValidacion.CategoriaInvalida)
            .OverridePropertyName(CamposFormulario.Categoria);
        validador.RuleFor(marca)
            .TextoObligatorio(Equipo.LongitudMarca, MensajesValidacion.MarcaVacia, MensajesValidacion.MarcaDemasiadoLarga)
            .ConFormato(FormatosDeTexto.TieneLetraONumero, MensajesValidacion.MarcaFormatoInvalido)
            .OverridePropertyName(CamposFormulario.Marca);
    }
}
