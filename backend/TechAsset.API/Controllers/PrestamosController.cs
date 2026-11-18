using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechAsset.API.Contracts;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;

namespace TechAsset.API.Controllers;

/// <summary>
/// RF-09 a RF-12. El Colaborador solicita y ve solo lo suyo; el Responsable de Tecnología aprueba, rechaza y registra devoluciones;
/// el Administrador consulta pero no aprueba (S-10).
/// </summary>
[ApiController]
[Route("api/prestamos")]
[Authorize]
public sealed class PrestamosController : ControllerBase
{
    private readonly IPrestamoService _prestamos;
    private readonly IConsultaService _consultas;

    public PrestamosController(IPrestamoService prestamos, IConsultaService consultas)
    {
        _prestamos = prestamos;
        _consultas = consultas;
    }

    [HttpGet]
    [ProducesResponseType(typeof(Paginado<PrestamoDto>), StatusCodes.Status200OK)]
    public Task<IActionResult> Listar(
        [FromQuery] string? estado, [FromQuery] Guid? equipoId, [FromQuery] Guid? usuarioId, [FromQuery] DateOnly? desde,
        [FromQuery] DateOnly? hasta, [FromQuery] int pagina = 1, [FromQuery] int tamano = Pagina.TamanoPorDefecto,
        CancellationToken cancellationToken = default) =>
        ListarAsync(new FiltroPrestamos(estado, equipoId, usuarioId, desde, hasta, false, pagina, tamano), cancellationToken);

    /// <summary>RF-12: los préstamos Activo, los más próximos a vencer primero.</summary>
    [HttpGet("activos")]
    [Authorize(Policy = Politicas.Gestion)]
    public Task<IActionResult> Activos(
        [FromQuery] Guid? equipoId, [FromQuery] Guid? usuarioId, [FromQuery] int pagina = 1,
        [FromQuery] int tamano = Pagina.TamanoPorDefecto, CancellationToken cancellationToken = default) =>
        ListarAsync(new FiltroPrestamos(null, equipoId, usuarioId, null, null, true, pagina, tamano), cancellationToken);

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obtener(Guid id, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ObtenerPrestamoAsync(id, User.ObtenerActor(), cancellationToken));

    [HttpPost]
    [Authorize(Policy = Politicas.SolicitarPrestamos)]
    [ProducesResponseType(typeof(PrestamoDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Solicitar([CuerpoOpcional] SolicitarPrestamoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new SolicitarPrestamoDto(null, null, null));
        return this.Creado(await _prestamos.SolicitarAsync(solicitud, User.ObtenerActor(), cancellationToken));
    }

    /// <summary>S-31: el Responsable registra el préstamo a nombre de un colaborador; queda Activo.</summary>
    [HttpPost("directo")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    [ProducesResponseType(typeof(PrestamoDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RegistrarDirecto([CuerpoOpcional] RegistrarPrestamoDirectoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new RegistrarPrestamoDirectoDto(null, null, null, null));
        return this.Creado(await _prestamos.RegistrarDirectoAsync(solicitud, User.ObtenerActor(), cancellationToken));
    }

    [HttpPost("{id:guid}/aprobar")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public async Task<IActionResult> Aprobar(Guid id, CancellationToken cancellationToken) =>
        this.Traducir(await _prestamos.AprobarAsync(id, User.ObtenerActor(), cancellationToken));

    [HttpPost("{id:guid}/rechazar")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public async Task<IActionResult> Rechazar(Guid id, [CuerpoOpcional] RechazarPrestamoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new RechazarPrestamoDto(null));
        return this.Traducir(await _prestamos.RechazarAsync(id, solicitud, User.ObtenerActor(), cancellationToken));
    }

    [HttpPost("{id:guid}/devolucion")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public async Task<IActionResult> Devolver(Guid id, [CuerpoOpcional] DevolverPrestamoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new DevolverPrestamoDto(null, null));
        return this.Traducir(await _prestamos.DevolverAsync(id, solicitud, User.ObtenerActor(), cancellationToken));
    }

    private async Task<IActionResult> ListarAsync(FiltroPrestamos filtro, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ListarPrestamosAsync(filtro, User.ObtenerActor(), cancellationToken));
}
