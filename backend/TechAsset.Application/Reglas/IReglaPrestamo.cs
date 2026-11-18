using TechAsset.Domain.Entities;

namespace TechAsset.Application.Reglas;

/// <summary>Lo que una regla necesita saber para decidir. El servicio lo arma antes de evaluar (las reglas no consultan la base).</summary>
public sealed record ContextoPrestamo(Prestamo Prestamo, Equipo Equipo, bool ExistePrestamoActivoDelEquipo);

public sealed record ResultadoRegla(bool Cumple, string? Mensaje)
{
    public static ResultadoRegla Cumplida { get; } = new(true, null);

    public static ResultadoRegla Incumple(string mensaje) => new(false, mensaje);
}

/// <summary>
/// Estrategia: una regla de negocio de la aprobación de un préstamo (RN-01 a RN-04). Agregar una regla es crear una clase y
/// registrarla; PrestamoService no cambia. Las reglas se repiten en Domain (las entidades) y en la base (tres capas).
/// </summary>
public interface IReglaPrestamo
{
    string Codigo { get; }

    ResultadoRegla Evaluar(ContextoPrestamo contexto);
}
