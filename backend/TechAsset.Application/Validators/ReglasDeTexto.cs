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
