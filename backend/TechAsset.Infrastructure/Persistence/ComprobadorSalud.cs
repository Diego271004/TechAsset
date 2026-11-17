using Microsoft.EntityFrameworkCore;
using TechAsset.Application.Interfaces;

namespace TechAsset.Infrastructure.Persistence;

public class ComprobadorSalud : IComprobadorSalud
{
    private readonly TechAssetDbContext _contexto;

    public ComprobadorSalud(TechAssetDbContext contexto)
    {
        _contexto = contexto;
    }

    public async Task<bool> BaseDeDatosDisponibleAsync(CancellationToken cancellationToken)
    {
        try
        {
            await _contexto.Usuarios.AsNoTracking().AnyAsync(cancellationToken);
            return true;
        }
        catch (Exception)
        {
            return false;
        }
    }
}
