using TechAsset.Domain.Entities;

namespace TechAsset.Application.Interfaces;

// Puertos de escritura: devuelven entidades con seguimiento; los cambios se confirman con IUnidadDeTrabajo.

public interface IUsuarioRepository
{
    Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken cancellationToken);
    Task<Usuario?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken);
    Task<int> ContarAdministradoresHabilitadosAsync(CancellationToken cancellationToken);
    void Agregar(Usuario usuario);
}

public interface IEquipoRepository
{
    Task<Equipo?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken);
    Task<bool> ExisteCodigoAsync(string codigoNormalizado, CancellationToken cancellationToken);
    void Agregar(Equipo equipo);
}

public interface IPrestamoRepository
{
    Task<Prestamo?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken);
    Task<bool> ExistePrestamoActivoAsync(Guid equipoId, CancellationToken cancellationToken);
    void Agregar(Prestamo prestamo);
}

public interface IMovimientoRepository
{
    void Agregar(Movimiento movimiento);
}
