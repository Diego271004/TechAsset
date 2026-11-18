using TechAsset.Application.Common;
using TechAsset.Application.DTOs;

namespace TechAsset.Application.Interfaces;

/// <summary>
/// Puerto de lectura: listados y reportes calculados en la base (filtros, búsqueda y paginación en el servidor).
/// Devuelve DTOs ya proyectados; no hay seguimiento de entidades.
/// </summary>
public interface IConsultasRepositorio
{
    Task<Paginado<UsuarioDto>> ListarUsuariosAsync(FiltroUsuarios filtro, CancellationToken cancellationToken);
    Task<UsuarioDto?> ObtenerUsuarioAsync(Guid id, CancellationToken cancellationToken);

    Task<IReadOnlyList<ColaboradorDto>> ListarColaboradoresAsync(string? texto, int limite, CancellationToken cancellationToken);

    Task<Paginado<EquipoDto>> ListarEquiposAsync(FiltroEquipos filtro, CancellationToken cancellationToken);
    Task<EquipoDto?> ObtenerEquipoAsync(Guid id, CancellationToken cancellationToken);

    Task<Paginado<PrestamoDto>> ListarPrestamosAsync(FiltroPrestamos filtro, DateOnly hoy, CancellationToken cancellationToken);
    Task<PrestamoDto?> ObtenerPrestamoAsync(Guid id, DateOnly hoy, CancellationToken cancellationToken);

    Task<DashboardDto> ObtenerDashboardAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<EquiposPorEstadoDto>> EquiposPorEstadoAsync(CancellationToken cancellationToken);
    Task<IReadOnlyList<EquipoMasUtilizadoDto>> EquiposMasUtilizadosAsync(int limite, CancellationToken cancellationToken);
    Task<IReadOnlyList<PrestamosPorAreaDto>> PrestamosPorAreaAsync(CancellationToken cancellationToken);
    Task<Paginado<MovimientoDto>> ListarMovimientosAsync(FiltroMovimientos filtro, CancellationToken cancellationToken);
}
