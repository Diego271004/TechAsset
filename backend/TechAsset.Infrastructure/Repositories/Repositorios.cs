using Microsoft.EntityFrameworkCore;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Persistence;

namespace TechAsset.Infrastructure.Repositories;

// Repositorios de escritura: async, con seguimiento de cambios. No guardan: confirma IUnidadDeTrabajo, en una transacción.

public sealed class UsuarioRepository : IUsuarioRepository
{
    private readonly TechAssetDbContext _contexto;

    public UsuarioRepository(TechAssetDbContext contexto) => _contexto = contexto;

    public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken cancellationToken) =>
        _contexto.Usuarios.FirstOrDefaultAsync(usuario => usuario.Correo == correo, cancellationToken);

    public Task<Usuario?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
        _contexto.Usuarios.FirstOrDefaultAsync(usuario => usuario.Id == id, cancellationToken);

    public Task<int> ContarAdministradoresHabilitadosAsync(CancellationToken cancellationToken) =>
        _contexto.Usuarios.CountAsync(usuario => usuario.Rol == RolUsuario.Administrador && usuario.Habilitado, cancellationToken);

    public void Agregar(Usuario usuario) => _contexto.Usuarios.Add(usuario);
}

public sealed class EquipoRepository : IEquipoRepository
{
    private readonly TechAssetDbContext _contexto;

    public EquipoRepository(TechAssetDbContext contexto) => _contexto = contexto;

    public Task<Equipo?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
        _contexto.Equipos.FirstOrDefaultAsync(equipo => equipo.Id == id, cancellationToken);

    public Task<bool> ExisteCodigoAsync(string codigoNormalizado, CancellationToken cancellationToken) =>
        _contexto.Equipos.AnyAsync(equipo => equipo.CodigoPatrimonial == codigoNormalizado, cancellationToken);

    public void Agregar(Equipo equipo) => _contexto.Equipos.Add(equipo);
}

public sealed class PrestamoRepository : IPrestamoRepository
{
    private readonly TechAssetDbContext _contexto;

    public PrestamoRepository(TechAssetDbContext contexto) => _contexto = contexto;

    public Task<Prestamo?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
        _contexto.Prestamos.FirstOrDefaultAsync(prestamo => prestamo.Id == id, cancellationToken);

    public Task<bool> ExistePrestamoActivoAsync(Guid equipoId, CancellationToken cancellationToken) =>
        _contexto.Prestamos.AnyAsync(
            prestamo => prestamo.EquipoId == equipoId && prestamo.Estado == EstadoPrestamo.Activo, cancellationToken);

    public void Agregar(Prestamo prestamo) => _contexto.Prestamos.Add(prestamo);
}

public sealed class MovimientoRepository : IMovimientoRepository
{
    private readonly TechAssetDbContext _contexto;

    public MovimientoRepository(TechAssetDbContext contexto) => _contexto = contexto;

    public void Agregar(Movimiento movimiento) => _contexto.Movimientos.Add(movimiento);
}

/// <summary>Un único SaveChanges es una única transacción: préstamo, equipo y movimientos se confirman juntos o ninguno.</summary>
public sealed class UnidadDeTrabajo : IUnidadDeTrabajo
{
    private readonly TechAssetDbContext _contexto;

    public UnidadDeTrabajo(TechAssetDbContext contexto) => _contexto = contexto;

    public async Task GuardarAsync(CancellationToken cancellationToken)
    {
        try
        {
            await _contexto.SaveChangesAsync(cancellationToken);
        }
        catch (Exception error) when (error is DbUpdateException or DbUpdateConcurrencyException
            && TraductorDeErroresBd.Traducir(error) is not null)
        {
            _contexto.ChangeTracker.Clear();
            throw TraductorDeErroresBd.Traducir(error)!;
        }
    }
}
