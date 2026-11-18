using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TechAsset.API.Contracts;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;

namespace TechAsset.API.Controllers;

/// <summary>RF-01 a RF-04. Solo el Administrador (RN-09): los demás roles reciben 403.</summary>
[ApiController]
[Route("api/usuarios")]
[Authorize(Policy = Politicas.GestionUsuarios)]
public sealed class UsuariosController : ControllerBase
{
    private readonly IUsuarioService _usuarios;
    private readonly IConsultaService _consultas;

    public UsuariosController(IUsuarioService usuarios, IConsultaService consultas)
    {
        _usuarios = usuarios;
        _consultas = consultas;
    }

    [HttpGet]
    [ParametrosDeConsultaValidos]
    [ProducesResponseType(typeof(Paginado<UsuarioDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(
        [FromQuery] string? texto, [FromQuery] string? rol, [FromQuery] bool? habilitado, [FromQuery] string? area,
        [FromQuery] string? orden, [FromQuery] string? direccion,
        [FromQuery] int pagina = 1, [FromQuery] int tamano = Pagina.TamanoPorDefecto, CancellationToken cancellationToken = default) =>
        this.Traducir(await _consultas.ListarUsuariosAsync(
            new FiltroUsuarios(texto, rol, habilitado, area, pagina, tamano, orden, direccion), User.ObtenerActor(), cancellationToken));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obtener(Guid id, CancellationToken cancellationToken) =>
        this.Traducir(await _consultas.ObtenerUsuarioAsync(id, User.ObtenerActor(), cancellationToken));

    [HttpPost]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType(typeof(MensajeResponse), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Crear([CuerpoOpcional] CrearUsuarioDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new CrearUsuarioDto(null, null, null, null, null, null, null),
            (solicitud, actor) => _usuarios.CrearAsync(solicitud, actor, cancellationToken), creado: true);

    [HttpPut("{id:guid}")]
    public Task<IActionResult> Actualizar(Guid id, [CuerpoOpcional] ActualizarUsuarioDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new ActualizarUsuarioDto(null, null, null, null),
            (solicitud, actor) => _usuarios.ActualizarAsync(id, solicitud, actor, cancellationToken));

    /// <summary>Habilita o deshabilita (RN-09). No existe DELETE: un usuario nunca se elimina (S-08).</summary>
    [HttpPatch("{id:guid}/estado")]
    public Task<IActionResult> CambiarEstado(Guid id, [CuerpoOpcional] CambiarEstadoUsuarioDto? dto, CancellationToken cancellationToken) =>
        this.Ejecutar(
            dto, new CambiarEstadoUsuarioDto(null),
            (solicitud, actor) => _usuarios.CambiarEstadoAsync(id, solicitud, actor, cancellationToken));
}
