using TechAsset.Application.Common;
using TechAsset.Application.DTOs;

namespace TechAsset.Application.Interfaces;

public interface IAuthService
{
    Task<ResultadoAutenticacion> IniciarSesionAsync(LoginRequestDto dto, CancellationToken cancellationToken);

    /// <summary>
    /// Emite un token nuevo para la sesión que ya está abierta. Que la persona siga habilitada y con el mismo rol lo comprueba la
    /// API en cada petición autenticada (SesionVigente); aquí solo se vigila la duración máxima absoluta desde el inicio real.
    /// </summary>
    Task<ResultadoAutenticacion> RenovarSesionAsync(Guid usuarioId, DateTime? inicioDeSesion, CancellationToken cancellationToken);
}

/// <summary>RF-01, RF-02 y RF-04. Solo el Administrador (RN-09); la API lo exige con políticas y el servicio lo vuelve a comprobar.</summary>
public interface IUsuarioService
{
    Task<ResultadoOperacion<UsuarioDto>> CrearAsync(CrearUsuarioDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<UsuarioDto>> ActualizarAsync(Guid id, ActualizarUsuarioDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<UsuarioDto>> CambiarEstadoAsync(Guid id, CambiarEstadoUsuarioDto dto, Actor actor, CancellationToken cancellationToken);
}

/// <summary>RF-05, RF-06 y RF-08. Administrador y Responsable de Tecnología.</summary>
public interface IEquipoService
{
    Task<ResultadoOperacion<EquipoDto>> RegistrarAsync(CrearEquipoDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<EquipoDto>> ActualizarAsync(Guid id, ActualizarEquipoDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<EquipoDto>> CambiarEstadoAsync(Guid id, CambiarEstadoEquipoDto dto, Actor actor, CancellationToken cancellationToken);
}

/// <summary>RF-09 y RF-10. El Colaborador solicita; el Responsable de Tecnología aprueba, rechaza y registra la devolución.</summary>
public interface IPrestamoService
{
    Task<ResultadoOperacion<PrestamoDto>> SolicitarAsync(SolicitarPrestamoDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<PrestamoDto>> RegistrarDirectoAsync(RegistrarPrestamoDirectoDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<PrestamoDto>> AprobarAsync(Guid id, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<PrestamoDto>> RechazarAsync(Guid id, RechazarPrestamoDto dto, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<PrestamoDto>> DevolverAsync(Guid id, DevolverPrestamoDto dto, Actor actor, CancellationToken cancellationToken);
}

/// <summary>Listados, búsquedas y reportes (RF-03, RF-07, RF-11 a RF-17), con permisos por rol y paginación en el servidor.</summary>
public interface IConsultaService
{
    Task<ResultadoOperacion<Paginado<UsuarioDto>>> ListarUsuariosAsync(FiltroUsuarios filtro, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<UsuarioDto>> ObtenerUsuarioAsync(Guid id, Actor actor, CancellationToken cancellationToken);

    Task<ResultadoOperacion<IReadOnlyList<ColaboradorDto>>> ListarColaboradoresAsync(string? texto, Actor actor, CancellationToken cancellationToken);

    Task<ResultadoOperacion<Paginado<EquipoDto>>> ListarEquiposAsync(FiltroEquipos filtro, CancellationToken cancellationToken);
    Task<ResultadoOperacion<EquipoDto>> ObtenerEquipoAsync(Guid id, CancellationToken cancellationToken);

    Task<ResultadoOperacion<Paginado<PrestamoDto>>> ListarPrestamosAsync(FiltroPrestamos filtro, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<PrestamoDto>> ObtenerPrestamoAsync(Guid id, Actor actor, CancellationToken cancellationToken);

    Task<ResultadoOperacion<DashboardDto>> ObtenerDashboardAsync(Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<IReadOnlyList<EquiposPorEstadoDto>>> EquiposPorEstadoAsync(Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<IReadOnlyList<EquipoMasUtilizadoDto>>> EquiposMasUtilizadosAsync(int? limite, Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<IReadOnlyList<PrestamosPorAreaDto>>> PrestamosPorAreaAsync(Actor actor, CancellationToken cancellationToken);
    Task<ResultadoOperacion<Paginado<MovimientoDto>>> ListarMovimientosAsync(FiltroMovimientos filtro, Actor actor, CancellationToken cancellationToken);
}
