using FluentValidation;
using FluentValidation.Results;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Common;

public enum EstadoAutenticacion
{
    Exitoso,
    CredencialesInvalidas,
    DatosInvalidos,
    SesionInvalida, // renovar: el token no trae el inicio de la sesión o la persona ya no existe
    SesionMaxima // renovar: la sesión superó su duración máxima absoluta
}

/// <summary>Resultado del inicio y de la renovación de sesión. La API solo lo traduce a HTTP (200 / 401 / 400).</summary>
public sealed class ResultadoAutenticacion
{
    private static readonly IReadOnlyDictionary<string, string[]> SinErrores = new Dictionary<string, string[]>();

    public EstadoAutenticacion Estado { get; }
    public LoginResponseDto? Respuesta { get; }
    public string? Mensaje { get; }

    public IReadOnlyDictionary<string, string[]> Errores { get; }

    private ResultadoAutenticacion(
        EstadoAutenticacion estado,
        LoginResponseDto? respuesta,
        string? mensaje,
        IReadOnlyDictionary<string, string[]> errores)
    {
        Estado = estado;
        Respuesta = respuesta;
        Mensaje = mensaje;
        Errores = errores;
    }

    public static ResultadoAutenticacion Exitoso(LoginResponseDto respuesta) =>
        new(EstadoAutenticacion.Exitoso, respuesta, null, SinErrores);

    public static ResultadoAutenticacion CredencialesInvalidas() =>
        new(EstadoAutenticacion.CredencialesInvalidas, null, Domain.Common.MensajesValidacion.CredencialesInvalidas, SinErrores);

    public static ResultadoAutenticacion DatosInvalidos(IReadOnlyDictionary<string, string[]> errores) =>
        new(EstadoAutenticacion.DatosInvalidos, null, null, errores);

    public static ResultadoAutenticacion SesionInvalida() =>
        new(EstadoAutenticacion.SesionInvalida, null, Domain.Common.MensajesValidacion.SesionTerminada, SinErrores);

    public static ResultadoAutenticacion SesionMaxima() =>
        new(EstadoAutenticacion.SesionMaxima, null, Domain.Common.MensajesValidacion.SesionMaxima, SinErrores);
}

public enum EstadoOperacion
{
    Exitoso,
    DatosInvalidos, // 400: errores por campo
    NoEncontrado, // 404
    SinPermiso, // 403
    Conflicto // 409: regla de negocio (RN-01, RN-06...); lleva el mensaje para el usuario y el código de la regla
}

/// <summary>Resultado de un caso de uso. La API solo lo traduce a HTTP; las decisiones de negocio ya están tomadas aquí.</summary>
public sealed class ResultadoOperacion<T>
{
    private static readonly IReadOnlyDictionary<string, string[]> SinErrores = new Dictionary<string, string[]>();

    public EstadoOperacion Estado { get; }
    public T? Valor { get; }
    public IReadOnlyDictionary<string, string[]> Errores { get; }
    public string? Mensaje { get; }

    /// <summary>Código de la regla que impidió la operación (por ejemplo RN-01). Solo en conflictos.</summary>
    public string? Codigo { get; }

    /// <summary>Campo del formulario al que se asocia el conflicto (por ejemplo «correo»), si lo hay.</summary>
    public string? Campo { get; }

    private ResultadoOperacion(
        EstadoOperacion estado, T? valor, IReadOnlyDictionary<string, string[]> errores, string? mensaje,
        string? codigo = null, string? campo = null)
    {
        Estado = estado;
        Valor = valor;
        Errores = errores;
        Mensaje = mensaje;
        Codigo = codigo;
        Campo = campo;
    }

    public static ResultadoOperacion<T> Exitoso(T valor) => new(EstadoOperacion.Exitoso, valor, SinErrores, null);

    public static ResultadoOperacion<T> DatosInvalidos(IReadOnlyDictionary<string, string[]> errores) =>
        new(EstadoOperacion.DatosInvalidos, default, errores, null);

    public static ResultadoOperacion<T> DatosInvalidos(string campo, string mensaje) =>
        DatosInvalidos(new Dictionary<string, string[]> { [campo] = [mensaje] });

    public static ResultadoOperacion<T>? SiNoEsValido(ValidationResult validacion) =>
        validacion.IsValid ? null : DatosInvalidos(validacion.Errors.AgruparPorCampo());

    public static ResultadoOperacion<T> NoEncontrado() => new(EstadoOperacion.NoEncontrado, default, SinErrores, null);

    public static ResultadoOperacion<T> SinPermiso() => new(EstadoOperacion.SinPermiso, default, SinErrores, null);

    public static ResultadoOperacion<T> Conflicto(string mensaje, string? codigo = null, string? campo = null) =>
        new(EstadoOperacion.Conflicto, default, SinErrores, mensaje, codigo, campo);

    public static ResultadoOperacion<T> Conflicto(ReglaDeNegocioException regla, string? campo = null) =>
        Conflicto(regla.Message, regla.Codigo, campo);
}

public static class ReglasEnServicios
{
    /// <summary>
    /// Ejecuta un caso de uso y traduce a conflicto (409) cualquier regla de negocio violada, ya sea por una entidad
    /// del Domain, por una IReglaPrestamo o por la propia base de datos (que Infrastructure convierte en la misma excepción).
    /// </summary>
    public static async Task<ResultadoOperacion<T>> ComoConflictoAsync<T>(Func<Task<ResultadoOperacion<T>>> operacion)
    {
        try
        {
            return await operacion();
        }
        catch (ReglaDeNegocioException regla)
        {
            return ResultadoOperacion<T>.Conflicto(regla);
        }
    }

    /// <summary>
    /// El esqueleto que comparten todos los casos de uso con datos de entrada: dto no nulo, rol autorizado (si no, sin permiso),
    /// normalización opcional, validación (si falla, datos inválidos) y, solo entonces, la operación propia del caso de uso.
    /// </summary>
    public static Task<ResultadoOperacion<T>> EjecutarAsync<T, TDto>(
        TDto dto,
        bool autorizado,
        IValidator<TDto> validador,
        Func<TDto, TDto>? normalizar,
        Func<TDto, Task<ResultadoOperacion<T>>> operacion,
        CancellationToken cancellationToken) =>
        ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (!autorizado)
            {
                return ResultadoOperacion<T>.SinPermiso();
            }

            var solicitud = normalizar is null ? dto : normalizar(dto);
            if (ResultadoOperacion<T>.SiNoEsValido(await validador.ValidateAsync(solicitud, cancellationToken)) is { } invalido)
            {
                return invalido;
            }
            return await operacion(solicitud);
        });
}

public static class UnidadDeTrabajoExtensions
{
    /// <summary>Confirma la transacción y entrega el DTO como resultado exitoso: el final común de los casos de uso que crean o modifican.</summary>
    public static async Task<ResultadoOperacion<T>> GuardarYDevolverAsync<T>(
        this IUnidadDeTrabajo unidad, T dto, CancellationToken cancellationToken)
    {
        await unidad.GuardarAsync(cancellationToken);
        return ResultadoOperacion<T>.Exitoso(dto);
    }
}
