using Microsoft.EntityFrameworkCore;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Persistence;

namespace TechAsset.Infrastructure.Repositories;

public sealed class UsuarioRepository : IUsuarioRepository
{
    private readonly TechAssetDbContext _contexto;

    public UsuarioRepository(TechAssetDbContext contexto)
    {
        _contexto = contexto;
    }

    public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken cancellationToken) =>
        _contexto.Usuarios.AsNoTracking().FirstOrDefaultAsync(usuario => usuario.Correo == correo, cancellationToken);

    public Task<Usuario?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken) =>
        _contexto.Usuarios.AsNoTracking().FirstOrDefaultAsync(usuario => usuario.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Usuario>> ListarAsync(RolUsuario? rol, CancellationToken cancellationToken)
    {
        var consulta = _contexto.Usuarios.AsNoTracking();
        if (rol is { } rolFiltrado)
        {
            consulta = consulta.Where(usuario => usuario.Rol == rolFiltrado);
        }

        return await consulta.OrderBy(usuario => usuario.NombreCompleto).ToListAsync(cancellationToken);
    }

    public async Task AgregarAsync(Usuario usuario, CancellationToken cancellationToken)
    {
        _contexto.Usuarios.Add(usuario);
        await _contexto.SaveChangesAsync(cancellationToken);
    }
}
