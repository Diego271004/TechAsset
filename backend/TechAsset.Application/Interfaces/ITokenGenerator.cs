using TechAsset.Domain.Entities;

namespace TechAsset.Application.Interfaces;

public interface ITokenGenerator
{
    /// <summary>Token de una sesión nueva (login): su inicio real es ahora.</summary>
    (string token, DateTime expiraEn) Generar(Usuario usuario);

    /// <summary>
    /// Token de una sesión renovada: conserva el <paramref name="inicioDeSesion"/> original y nunca vence después de
    /// inicio + <see cref="DuracionMaximaDeSesion"/>, aunque falte tiempo para la expiración normal.
    /// </summary>
    (string token, DateTime expiraEn) Generar(Usuario usuario, DateTime inicioDeSesion);

    /// <summary>Lo máximo que puede durar una sesión desde su inicio, sin importar cuántas veces se renueve.</summary>
    TimeSpan DuracionMaximaDeSesion { get; }
}
