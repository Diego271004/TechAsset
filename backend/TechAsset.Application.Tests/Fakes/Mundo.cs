using Microsoft.Extensions.Options;
using TechAsset.Application.Common;
using TechAsset.Application.Reglas;
using TechAsset.Application.Services;
using TechAsset.Application.Validators;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Tests.Fakes;

/// <summary>Arma los servicios de Application con repositorios en memoria y deja a mano un usuario por rol.</summary>
public sealed class Mundo
{
    public FakeUsuarioRepository Usuarios { get; } = new();
    public FakeEquipoRepository Equipos { get; } = new();
    public FakePrestamoRepository Prestamos { get; } = new();
    public FakeMovimientoRepository Movimientos { get; } = new();
    public FakeUnidadDeTrabajo Unidad { get; } = new();
    public FakeReloj Reloj { get; } = new();
    public FakeConsultasRepositorio Consultas { get; }
    public FakePasswordHasher Hasher { get; } = new();

    public Usuario Administrador { get; }
    public Usuario Responsable { get; }
    public Usuario Colaborador { get; }

    public Mundo()
    {
        Consultas = new FakeConsultasRepositorio(Usuarios, Equipos, Prestamos);
        Administrador = Usuarios.Sembrar("carla.rojas@innovatech.com.pe", RolUsuario.Administrador);
        Responsable = Usuarios.Sembrar("mario.huaman@innovatech.com.pe", RolUsuario.ResponsableTecnologia);
        Colaborador = Usuarios.Sembrar("ana.torres@innovatech.com.pe", RolUsuario.Colaborador);
    }

    public static Actor ComoActor(Usuario usuario) => new(usuario.Id, usuario.Rol);

    public Actor ActorAdministrador => ComoActor(Administrador);
    public Actor ActorResponsable => ComoActor(Responsable);
    public Actor ActorColaborador => ComoActor(Colaborador);

    public static IReadOnlyList<IReglaPrestamo> TodasLasReglas { get; } =
    [
        new ReglaEquipoSinPrestamoActivo(), new ReglaEquipoNoEnMantenimiento(), new ReglaEquipoNoDadoDeBaja(),
        new ReglaFechaDevolucionPosterior(),
    ];

    private RegistradorDeMovimientos Registrador => new(Movimientos, Reloj);

    public UsuarioService CrearUsuarioService() => new(
        new CrearUsuarioValidator(Options.Create(new OpcionesAutenticacion())), new ActualizarUsuarioValidator(),
        new CambiarEstadoUsuarioValidator(), Usuarios, Hasher, Unidad, Registrador);

    public EquipoService CrearEquipoService() => new(
        new CrearEquipoValidator(), new ActualizarEquipoValidator(), new CambiarEstadoEquipoValidator(),
        Equipos, Prestamos, Unidad, Registrador);

    public PrestamoService CrearPrestamoService(IEnumerable<IReglaPrestamo>? reglas = null) => new(
        new SolicitarPrestamoValidator(Reloj), new RegistrarPrestamoDirectoValidator(Reloj), new RechazarPrestamoValidator(), new DevolverPrestamoValidator(Reloj),
        Prestamos, Equipos, Usuarios, Consultas, reglas ?? TodasLasReglas, Unidad, Registrador, Reloj);

    public ConsultaService CrearConsultaService() => new(Consultas, Reloj);

    /// <summary>Un préstamo ya cargado en el repositorio, en el estado pedido (Pendiente, Activo, Devuelto o Rechazado).</summary>
    public Prestamo SembrarPrestamo(Equipo equipo, EstadoPrestamo estado = EstadoPrestamo.Pendiente, Usuario? solicitante = null)
    {
        var hoy = Reloj.Hoy;
        var prestamo = Prestamo.Solicitar(
            (solicitante ?? Colaborador).Id, equipo.Id, hoy, hoy.AddDays(7), hoy, Reloj.Ahora);
        switch (estado)
        {
            case EstadoPrestamo.Activo:
                prestamo.Aprobar(Responsable.Id, equipo);
                break;
            case EstadoPrestamo.Devuelto:
                prestamo.Aprobar(Responsable.Id, equipo);
                prestamo.Devolver(hoy, "Sin novedades.", equipo);
                break;
            case EstadoPrestamo.Rechazado:
                prestamo.Rechazar(Responsable.Id, "No hay stock.");
                break;
        }
        Prestamos.Prestamos.Add(prestamo);
        return prestamo;
    }
}
