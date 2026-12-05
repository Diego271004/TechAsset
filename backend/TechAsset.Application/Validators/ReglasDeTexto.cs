using System.Text.RegularExpressions;
using FluentValidation;

namespace TechAsset.Application.Validators;

/// <summary>Reglas de texto repetidas en los validadores: obligatorio con su mensaje y largo máximo con el suyo.</summary>
public static class ReglasDeTexto
{
    public static IRuleBuilderOptions<T, string?> TextoObligatorio<T>(
        this IRuleBuilderInitial<T, string?> regla, int maximo, string mensajeVacio, string mensajeLargo) =>
        regla
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage(mensajeVacio)
            .MaximumLength(maximo).WithMessage(mensajeLargo);

    /// <summary>Formato del texto ya recortado; se evalúa solo si el texto no está vacío ni es demasiado largo.</summary>
    public static IRuleBuilderOptions<T, string?> ConFormato<T>(
        this IRuleBuilderOptions<T, string?> regla, Func<string, bool> esValido, string mensaje) =>
        regla.Must(texto => esValido(texto!.Trim())).WithMessage(mensaje);

    public static IRuleBuilderOptions<T, string?> TextoOpcional<T>(
        this IRuleBuilder<T, string?> regla, int maximo, string mensajeLargo) =>
        regla.MaximumLength(maximo).WithMessage(mensajeLargo);

    public static IRuleBuilderOptions<T, string?> ValorDeLista<T>(
        this IRuleBuilderInitial<T, string?> regla, Func<string?, bool> esValido, string mensajeVacio, string mensajeInvalido) =>
        regla
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage(mensajeVacio)
            .Must(esValido).WithMessage(mensajeInvalido);
}

/// <summary>Formatos aceptados por campo; frontend/src/utils/validators.js aplica los mismos.</summary>
public static class FormatosDeTexto
{
    private static readonly TimeSpan Limite = TimeSpan.FromMilliseconds(100);

    // Nombres y apellidos: empiezan con letra; admiten letras (con tildes y ñ), espacios, apóstrofo, punto y guion.
    private static readonly Regex Nombre = new(@"^\p{L}[\p{L}\p{M} '’.\-]*$", RegexOptions.CultureInvariant, Limite);
    private static readonly Regex ConLetra = new(@"\p{L}", RegexOptions.CultureInvariant, Limite);
    private static readonly Regex ConLetraONumero = new(@"[\p{L}\p{N}]", RegexOptions.CultureInvariant, Limite);

    public static bool EsNombrePropio(string texto) => Nombre.IsMatch(texto);
    public static bool TieneLetra(string texto) => ConLetra.IsMatch(texto);
    public static bool TieneLetraONumero(string texto) => ConLetraONumero.IsMatch(texto);
}
