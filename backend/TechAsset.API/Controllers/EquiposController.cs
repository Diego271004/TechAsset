using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechAsset.API.Contracts;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;

namespace TechAsset.API.Controllers;

/// <summary>RF-05 a RF-08. Consultar: cualquier sesión (el Colaborador, solo lectura). Registrar y modificar: Administrador y Responsable.</summary>
[ApiController]
[Route("api/equipos")]
[Authorize]
public sealed class EquiposController : ControllerBase
{
    private readonly IEquipoService _equipos;
    private readonly IConsultaService _consultas;

    public EquiposController(IEquipoService equipos, IConsultaService consultas)
    {
        _equipos = equipos;
        _consultas = consultas;
    }

    [HttpGet]
    [ProducesResponseType(typeof(Paginado<EquipoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(
        [FromQuery] string? texto, [FromQuery] string? estado, [FromQuery] string? categoria,
        [FromQuery] int pagina = 1, [FromQuery] int tamano = Pagina.TamanoPorDefecto, CancellationToken cancellationToken = default) =>
        this.Traducir(await _consultas.ListarEquiposAsync(new FiltroEquipos(texto, estado, categoria, pagina, tamano), cancellationToken));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obtener(Guid id, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ObtenerEquipoAsync(id, cancellationToken));

    [HttpPost]
    [Authorize(Policy = Politicas.GestionEquipos)]
    [ProducesResponseType(typeof(EquipoDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Registrar([CuerpoOpcional] CrearEquipoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new CrearEquipoDto(null, null, null, null));
        return this.Creado(await _equipos.RegistrarAsync(solicitud, User.ObtenerActor(), cancellationToken));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Politicas.GestionEquipos)]
    public async Task<IActionResult> Actualizar(Guid id, [CuerpoOpcional] ActualizarEquipoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new ActualizarEquipoDto(null, null, null));
        return this.Traducir(await _equipos.ActualizarAsync(id, solicitud, User.ObtenerActor(), cancellationToken));
    }

    /// <summary>RF-08. No existe DELETE: un equipo se da de baja (RN-06, S-08).</summary>
    [HttpPatch("{id:guid}/estado")]
    [Authorize(Policy = Politicas.GestionEquipos)]
    public async Task<IActionResult> CambiarEstado(Guid id, [CuerpoOpcional] CambiarEstadoEquipoDto? dto, CancellationToken cancellationToken)
    {
        var solicitud = this.CuerpoOVacio(dto, new CambiarEstadoEquipoDto(null));
        return this.Traducir(await _equipos.CambiarEstadoAsync(id, solicitud, User.ObtenerActor(), cancellationToken));
    }
}
