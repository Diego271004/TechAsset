using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Services;

/// <summary>
/// Listados con filtros, búsqueda y paginación en el servidor, y reportes. Decide quién ve qué: el Colaborador solo ve sus
/// préstamos (se fuerza su Id en el filtro) y no ve usuarios, reportes ni movimientos (S-10).
/// </summary>
public sealed class ConsultaService : IConsultaService
{
    private const int LimitePorDefecto = 10;
    private const int LimiteMaximo = 50;
    private const int LimiteColaboradores = 20;

    private readonly IConsultasRepositorio _consultas;
    private readonly IReloj _reloj;

    public ConsultaService(IConsultasRepositorio consultas, IReloj reloj)
    {
        _consultas = consultas;
        _reloj = reloj;
    }

    public async Task<ResultadoOperacion<Paginado<UsuarioDto>>> ListarUsuariosAsync(
        FiltroUsuarios filtro, Actor actor, CancellationToken cancellationToken)
    {
        if (actor.Rol != RolUsuario.Administrador)
        {
            return ResultadoOperacion<Paginado<UsuarioDto>>.SinPermiso();
        }
        if (!string.IsNullOrEmpty(filtro.Rol) && !TextosDominio.TryRol(filtro.Rol, out _))
        {
            return ResultadoOperacion<Paginado<UsuarioDto>>.DatosInvalidos(CamposFormulario.Rol, MensajesValidacion.RolInvalido);
        }

        if (Orden.Validar<Paginado<UsuarioDto>>(filtro.Orden, filtro.Direccion, Orden.Usuarios) is { } ordenInvalido)
        {
            return ordenInvalido;
        }

        var pagina = Pagina.De(filtro.Pagina, filtro.TamanoPagina);
        var normalizado = filtro with
        {
            Texto = Limpiar(filtro.Texto),
            Area = Limpiar(filtro.Area),
            Pagina = pagina.Numero,
            TamanoPagina = pagina.Tamano,
            Orden = Orden.Canonico(filtro.Orden, Orden.Usuarios),
        };
        return ResultadoOperacion<Paginado<UsuarioDto>>.Exitoso(await _consultas.ListarUsuariosAsync(normalizado, cancellationToken));
    }

    public async Task<ResultadoOperacion<UsuarioDto>> ObtenerUsuarioAsync(Guid id, Actor actor, CancellationToken cancellationToken)
    {
        if (actor.Rol != RolUsuario.Administrador)
        {
            return ResultadoOperacion<UsuarioDto>.SinPermiso();
        }
        return Resultado(await _consultas.ObtenerUsuarioAsync(id, cancellationToken));
    }

    /// <summary>Solo el Responsable (quien registra préstamos directos) necesita elegir colaborador: máximo 20 resultados.</summary>
    public async Task<ResultadoOperacion<IReadOnlyList<ColaboradorDto>>> ListarColaboradoresAsync(
        string? texto, Actor actor, CancellationToken cancellationToken) =>
        actor.Rol != RolUsuario.ResponsableTecnologia
            ? ResultadoOperacion<IReadOnlyList<ColaboradorDto>>.SinPermiso()
            : ResultadoOperacion<IReadOnlyList<ColaboradorDto>>.Exitoso(
                await _consultas.ListarColaboradoresAsync(Limpiar(texto), LimiteColaboradores, cancellationToken));

    public async Task<ResultadoOperacion<Paginado<EquipoDto>>> ListarEquiposAsync(FiltroEquipos filtro, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrEmpty(filtro.Estado) && !TextosDominio.TryEstadoEquipo(filtro.Estado, out _))
        {
            return ResultadoOperacion<Paginado<EquipoDto>>.DatosInvalidos(CamposFormulario.Estado, MensajesValidacion.EstadoEquipoInvalido);
        }
        if (!string.IsNullOrEmpty(filtro.Categoria) && !CategoriasEquipo.EsValida(filtro.Categoria))
        {
            return ResultadoOperacion<Paginado<EquipoDto>>.DatosInvalidos(CamposFormulario.Categoria, MensajesValidacion.CategoriaInvalida);
        }

        if (Orden.Validar<Paginado<EquipoDto>>(filtro.Orden, filtro.Direccion, Orden.Equipos) is { } ordenInvalido)
        {
            return ordenInvalido;
        }

        var pagina = Pagina.De(filtro.Pagina, filtro.TamanoPagina);
        var normalizado = filtro with
        {
            Texto = Limpiar(filtro.Texto),
            Marca = Limpiar(filtro.Marca),
            Pagina = pagina.Numero,
            TamanoPagina = pagina.Tamano,
            Orden = Orden.Canonico(filtro.Orden, Orden.Equipos),
        };
        return ResultadoOperacion<Paginado<EquipoDto>>.Exitoso(await _consultas.ListarEquiposAsync(normalizado, cancellationToken));
    }

    public async Task<ResultadoOperacion<EquipoDto>> ObtenerEquipoAsync(Guid id, CancellationToken cancellationToken) =>
        Resultado(await _consultas.ObtenerEquipoAsync(id, cancellationToken));

    public async Task<ResultadoOperacion<Paginado<PrestamoDto>>> ListarPrestamosAsync(
        FiltroPrestamos filtro, Actor actor, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrEmpty(filtro.Estado) && !TextosDominio.TryEstadoPrestamo(filtro.Estado, out _))
        {
            return ResultadoOperacion<Paginado<PrestamoDto>>.DatosInvalidos(CamposFormulario.Estado, MensajesValidacion.EstadoEquipoInvalido);
        }
        if (filtro.SoloActivos && actor.Rol == RolUsuario.Colaborador)
        {
            return ResultadoOperacion<Paginado<PrestamoDto>>.SinPermiso();
        }

        if (Orden.Validar<Paginado<PrestamoDto>>(filtro.Orden, filtro.Direccion, Orden.Prestamos) is { } ordenInvalido)
        {
            return ordenInvalido;
        }
        if (Orden.ValidarRango<Paginado<PrestamoDto>>(filtro.Desde, filtro.Hasta) is { } rangoInvalido)
        {
            return rangoInvalido;
        }

        var pagina = Pagina.De(filtro.Pagina, filtro.TamanoPagina);
        var normalizado = filtro with
        {
            Texto = Limpiar(filtro.Texto),
            Orden = Orden.Canonico(filtro.Orden, Orden.Prestamos),
            UsuarioId = actor.Rol == RolUsuario.Colaborador ? actor.Id : filtro.UsuarioId,
            Pagina = pagina.Numero,
            TamanoPagina = pagina.Tamano,
        };
        return ResultadoOperacion<Paginado<PrestamoDto>>.Exitoso(
            await _consultas.ListarPrestamosAsync(normalizado, _reloj.Hoy, cancellationToken));
    }

    public async Task<ResultadoOperacion<PrestamoDto>> ObtenerPrestamoAsync(Guid id, Actor actor, CancellationToken cancellationToken)
    {
        var prestamo = await _consultas.ObtenerPrestamoAsync(id, _reloj.Hoy, cancellationToken);
        // Un Colaborador no distingue «no existe» de «es de otra persona».
        return prestamo is null || (actor.Rol == RolUsuario.Colaborador && prestamo.UsuarioId != actor.Id)
            ? ResultadoOperacion<PrestamoDto>.NoEncontrado()
            : ResultadoOperacion<PrestamoDto>.Exitoso(prestamo);
    }

    public Task<ResultadoOperacion<DashboardDto>> ObtenerDashboardAsync(Actor actor, CancellationToken cancellationToken) =>
        SoloGestionAsync(actor, () => _consultas.ObtenerDashboardAsync(cancellationToken));

    public Task<ResultadoOperacion<IReadOnlyList<EquiposPorEstadoDto>>> EquiposPorEstadoAsync(Actor actor, CancellationToken cancellationToken) =>
        SoloGestionAsync(actor, () => _consultas.EquiposPorEstadoAsync(cancellationToken));

    public Task<ResultadoOperacion<IReadOnlyList<EquipoMasUtilizadoDto>>> EquiposMasUtilizadosAsync(
        int? limite, Actor actor, CancellationToken cancellationToken) =>
        SoloGestionAsync(actor, () => _consultas.EquiposMasUtilizadosAsync(Math.Clamp(limite ?? LimitePorDefecto, 1, LimiteMaximo), cancellationToken));

    public Task<ResultadoOperacion<IReadOnlyList<PrestamosPorAreaDto>>> PrestamosPorAreaAsync(Actor actor, CancellationToken cancellationToken) =>
        SoloGestionAsync(actor, () => _consultas.PrestamosPorAreaAsync(cancellationToken));

    public async Task<ResultadoOperacion<Paginado<MovimientoDto>>> ListarMovimientosAsync(
        FiltroMovimientos filtro, Actor actor, CancellationToken cancellationToken)
    {
        if (actor.Rol != RolUsuario.Administrador)
        {
            return ResultadoOperacion<Paginado<MovimientoDto>>.SinPermiso();
        }
        if (!string.IsNullOrEmpty(filtro.Entidad) && !TextosDominio.TryEntidad(filtro.Entidad, out _))
        {
            return ResultadoOperacion<Paginado<MovimientoDto>>.DatosInvalidos("entidad", "Selecciona una entidad de la lista.");
        }

        if (Orden.Validar<Paginado<MovimientoDto>>(filtro.Orden, filtro.Direccion, Orden.Movimientos) is { } ordenInvalido)
        {
            return ordenInvalido;
        }
        if (Orden.ValidarRango<Paginado<MovimientoDto>>(filtro.Desde, filtro.Hasta) is { } rangoInvalido)
        {
            return rangoInvalido;
        }

        var pagina = Pagina.De(filtro.Pagina, filtro.TamanoPagina);
        var normalizado = filtro with
        {
            Pagina = pagina.Numero,
            TamanoPagina = pagina.Tamano,
            Texto = Limpiar(filtro.Texto),
            Orden = Orden.Canonico(filtro.Orden, Orden.Movimientos),
        };
        return ResultadoOperacion<Paginado<MovimientoDto>>.Exitoso(await _consultas.ListarMovimientosAsync(normalizado, cancellationToken));
    }

    /// <summary>Dashboard y reportes: Administrador y Responsable de Tecnología (S-10).</summary>
    private static async Task<ResultadoOperacion<T>> SoloGestionAsync<T>(Actor actor, Func<Task<T>> consulta) =>
        actor.Rol == RolUsuario.Colaborador
            ? ResultadoOperacion<T>.SinPermiso()
            : ResultadoOperacion<T>.Exitoso(await consulta());

    private static ResultadoOperacion<T> Resultado<T>(T? valor) where T : class =>
        valor is null ? ResultadoOperacion<T>.NoEncontrado() : ResultadoOperacion<T>.Exitoso(valor);

    private static string? Limpiar(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
