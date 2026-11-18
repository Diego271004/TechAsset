using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;

namespace TechAsset.API.Controllers;

/// <summary>RF-13 a RF-17: dashboard, reportes e historial de movimientos. Los números se calculan en la base de datos.</summary>
[ApiController]
[Authorize]
public sealed class ReportesController : ControllerBase
{
    private readonly IConsultaService _consultas;

    public ReportesController(IConsultaService consultas) => _consultas = consultas;

    /// <summary>Colaboradores habilitados (máximo 20, con búsqueda) para registrar un préstamo directo (S-31).</summary>
    [HttpGet("api/colaboradores")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public async Task<IActionResult> Colaboradores([FromQuery] string? texto, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ListarColaboradoresAsync(texto, User.ObtenerActor(), cancellationToken));

    [HttpGet("api/reportes/dashboard")]
    [Authorize(Policy = Politicas.Gestion)]
    public async Task<IActionResult> Dashboard(CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ObtenerDashboardAsync(User.ObtenerActor(), cancellationToken));

    [HttpGet("api/reportes/equipos-por-estado")]
    [Authorize(Policy = Politicas.Gestion)]
    public async Task<IActionResult> EquiposPorEstado(CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.EquiposPorEstadoAsync(User.ObtenerActor(), cancellationToken));

    [HttpGet("api/reportes/equipos-mas-utilizados")]
    [Authorize(Policy = Politicas.Gestion)]
    public async Task<IActionResult> MasUtilizados([FromQuery] int? limite, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.EquiposMasUtilizadosAsync(limite, User.ObtenerActor(), cancellationToken));

    [HttpGet("api/reportes/prestamos-por-area")]
    [Authorize(Policy = Politicas.Gestion)]
    public async Task<IActionResult> PrestamosPorArea(CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.PrestamosPorAreaAsync(User.ObtenerActor(), cancellationToken));

    [HttpGet("api/movimientos")]
    [ParametrosDeConsultaValidos]
    [Authorize(Policy = Politicas.Movimientos)]
    public async Task<IActionResult> Movimientos(
        [FromQuery] string? entidad, [FromQuery] Guid? actorId, [FromQuery] DateOnly? desde, [FromQuery] DateOnly? hasta,
        [FromQuery] string? texto, [FromQuery] string? orden, [FromQuery] string? direccion, [FromQuery] int pagina = 1, [FromQuery] int tamano = Pagina.TamanoPorDefecto, CancellationToken cancellationToken = default) =>
        this.Traducir(await _consultas.ListarMovimientosAsync(
            new FiltroMovimientos(entidad, actorId, desde, hasta, pagina, tamano, orden, direccion, texto), User.ObtenerActor(), cancellationToken));
}
