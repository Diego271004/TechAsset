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
    [ParametrosDeConsultaValidos]
    [ProducesResponseType(typeof(Paginado<PrestamoDto>), StatusCodes.Status200OK)]
    public Task<IActionResult> Listar(
        [FromQuery] string? estado, [FromQuery] Guid? equipoId, [FromQuery] Guid? usuarioId, [FromQuery] DateOnly? desde,
        [FromQuery] DateOnly? hasta, [FromQuery] string? texto, [FromQuery] string? orden, [FromQuery] string? direccion, [FromQuery] int pagina = 1, [FromQuery] int tamano = Pagina.TamanoPorDefecto,
        CancellationToken cancellationToken = default) =>
        ListarAsync(new FiltroPrestamos(estado, equipoId, usuarioId, desde, hasta, false, pagina, tamano, texto, orden, direccion), cancellationToken);

    /// <summary>RF-12: los préstamos Activo, los más próximos a vencer primero.</summary>
    [HttpGet("activos")]
    [ParametrosDeConsultaValidos]
    [Authorize(Policy = Politicas.Gestion)]
    public Task<IActionResult> Activos(
        [FromQuery] Guid? equipoId, [FromQuery] Guid? usuarioId, [FromQuery] string? texto, [FromQuery] string? orden,
        [FromQuery] string? direccion, [FromQuery] int pagina = 1,
        [FromQuery] int tamano = Pagina.TamanoPorDefecto, CancellationToken cancellationToken = default) =>
        ListarAsync(new FiltroPrestamos(null, equipoId, usuarioId, null, null, true, pagina, tamano, texto, orden, direccion), cancellationToken);

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obtener(Guid id, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ObtenerPrestamoAsync(id, User.ObtenerActor(), cancellationToken));

    [HttpPost]
    [Authorize(Policy = Politicas.SolicitarPrestamos)]
    [ProducesResponseType(typeof(PrestamoDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Solicitar([CuerpoOpcional] SolicitarPrestamoDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new SolicitarPrestamoDto(null, null, null),
            (solicitud, actor) => _prestamos.SolicitarAsync(solicitud, actor, cancellationToken), creado: true);

    /// <summary>S-31: el Responsable registra el préstamo a nombre de un colaborador; queda Activo.</summary>
    [HttpPost("directo")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    [ProducesResponseType(typeof(PrestamoDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status409Conflict)]
    public Task<IActionResult> RegistrarDirecto([CuerpoOpcional] RegistrarPrestamoDirectoDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new RegistrarPrestamoDirectoDto(null, null, null, null),
            (solicitud, actor) => _prestamos.RegistrarDirectoAsync(solicitud, actor, cancellationToken), creado: true);

    [HttpPost("{id:guid}/aprobar")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public async Task<IActionResult> Aprobar(Guid id, CancellationToken cancellationToken) =>
        this.Traducir(await _prestamos.AprobarAsync(id, User.ObtenerActor(), cancellationToken));

    [HttpPost("{id:guid}/rechazar")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public Task<IActionResult> Rechazar(Guid id, [CuerpoOpcional] RechazarPrestamoDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new RechazarPrestamoDto(null),
            (solicitud, actor) => _prestamos.RechazarAsync(id, solicitud, actor, cancellationToken));

    [HttpPost("{id:guid}/devolucion")]
    [Authorize(Policy = Politicas.DecidirPrestamos)]
    public Task<IActionResult> Devolver(Guid id, [CuerpoOpcional] DevolverPrestamoDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new DevolverPrestamoDto(null, null),
            (solicitud, actor) => _prestamos.DevolverAsync(id, solicitud, actor, cancellationToken));

    private async Task<IActionResult> ListarAsync(FiltroPrestamos filtro, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ListarPrestamosAsync(filtro, User.ObtenerActor(), cancellationToken));
}
