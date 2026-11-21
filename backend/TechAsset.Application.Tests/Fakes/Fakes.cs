using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Tests.Fakes;

/// <summary>Repositorio en memoria: busca por coincidencia exacta, como el índice único de la base.</summary>
public sealed class FakeUsuarioRepository : IUsuarioRepository
{
    public List<Usuario> Usuarios { get; } = new();

    /// <summary>Siembra un usuario de prueba (no es parte del puerto).</summary>
    public Usuario Sembrar(string correo, RolUsuario rol = RolUsuario.Colaborador, bool habilitado = true, string hash = "fake-hash:Clave#123")
    {
        var usuario = Usuario.Crear("Persona", "Número " + (Usuarios.Count + 1), correo, "Tecnología", rol, hash, habilitado);
        Usuarios.Add(usuario);
        return usuario;
    }

    public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken cancellationToken) =>
        Task.FromResult(Usuarios.FirstOrDefault(usuario => usuario.Correo == correo));

    public Task<Usuario?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Usuarios.FirstOrDefault(usuario => usuario.Id == id));

    public Task<int> ContarAdministradoresHabilitadosAsync(CancellationToken cancellationToken) =>
        Task.FromResult(Usuarios.Count(usuario => usuario.Rol == RolUsuario.Administrador && usuario.Habilitado));

    public void Agregar(Usuario usuario) => Usuarios.Add(usuario);
}

public sealed class FakeEquipoRepository : IEquipoRepository
{
    public List<Equipo> Equipos { get; } = new();

    public Equipo Sembrar(string codigo = "INV-0001", EstadoEquipo estado = EstadoEquipo.Disponible, string categoria = "Laptops")
    {
        var equipo = Equipo.Registrar(codigo, "Laptop de prueba", categoria, "Dell");
        if (estado is EstadoEquipo.Mantenimiento or EstadoEquipo.Baja)
        {
            equipo.CambiarEstado(estado, false);
        }
        else if (estado == EstadoEquipo.Prestado)
        {
            equipo.MarcarPrestado();
        }
        Equipos.Add(equipo);
        return equipo;
    }

    public Task<Equipo?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Equipos.FirstOrDefault(equipo => equipo.Id == id));

    public Task<bool> ExisteCodigoAsync(string codigoNormalizado, CancellationToken cancellationToken) =>
        Task.FromResult(Equipos.Any(equipo => equipo.CodigoPatrimonial == codigoNormalizado));

    public void Agregar(Equipo equipo) => Equipos.Add(equipo);
}

public sealed class FakePrestamoRepository : IPrestamoRepository
{
    public List<Prestamo> Prestamos { get; } = new();

    public Task<Prestamo?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Prestamos.FirstOrDefault(prestamo => prestamo.Id == id));

    public Task<bool> ExistePrestamoActivoAsync(Guid equipoId, CancellationToken cancellationToken) =>
        Task.FromResult(Prestamos.Any(prestamo => prestamo.EquipoId == equipoId && prestamo.Estado == EstadoPrestamo.Activo));

    public void Agregar(Prestamo prestamo) => Prestamos.Add(prestamo);
}

public sealed class FakeMovimientoRepository : IMovimientoRepository
{
    public List<Movimiento> Movimientos { get; } = new();

    public void Agregar(Movimiento movimiento) => Movimientos.Add(movimiento);
}

/// <summary>Cuenta los guardados y puede simular que la base rechaza el cambio con una regla (índice único, trigger...).</summary>
public sealed class FakeUnidadDeTrabajo : IUnidadDeTrabajo
{
    public int Guardados { get; private set; }

    public ReglaDeNegocioException? FalloAlGuardar { get; set; }

    public Task GuardarAsync(CancellationToken cancellationToken)
    {
        if (FalloAlGuardar is not null)
        {
            throw FalloAlGuardar;
        }
        Guardados++;
        return Task.CompletedTask;
    }
}

public sealed class FakeReloj : IReloj
{
    public static readonly DateOnly HoyFijo = new(2026, 11, 17);

    public DateOnly Hoy { get; set; } = HoyFijo;

    public DateTimeOffset Ahora => new(Hoy.ToDateTime(new TimeOnly(10, 30)), TimeSpan.Zero);
}

/// <summary>Puerto de lectura mínimo: arma el DTO del préstamo y guarda el último filtro que recibió cada listado.</summary>
public sealed class FakeConsultasRepositorio : IConsultasRepositorio
{
    private readonly FakeUsuarioRepository _usuarios;
    private readonly FakeEquipoRepository _equipos;
    private readonly FakePrestamoRepository _prestamos;

    public FakeConsultasRepositorio(FakeUsuarioRepository usuarios, FakeEquipoRepository equipos, FakePrestamoRepository prestamos)
    {
        _usuarios = usuarios;
        _equipos = equipos;
        _prestamos = prestamos;
    }

    public FiltroUsuarios? UltimoFiltroUsuarios { get; private set; }
    public FiltroEquipos? UltimoFiltroEquipos { get; private set; }
    public FiltroPrestamos? UltimoFiltroPrestamos { get; private set; }
    public FiltroMovimientos? UltimoFiltroMovimientos { get; private set; }
    public int? UltimoLimite { get; private set; }

    public Task<Paginado<UsuarioDto>> ListarUsuariosAsync(FiltroUsuarios filtro, CancellationToken cancellationToken)
    {
        UltimoFiltroUsuarios = filtro;
        return Task.FromResult(new Paginado<UsuarioDto>([], 0, filtro.Pagina, filtro.TamanoPagina));
    }

    public Task<UsuarioDto?> ObtenerUsuarioAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(_usuarios.Usuarios.FirstOrDefault(usuario => usuario.Id == id)?.ADto());

    public Task<IReadOnlyList<ColaboradorDto>> ListarColaboradoresAsync(string? texto, int limite, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<ColaboradorDto>>([]);

    public Task<Paginado<EquipoDto>> ListarEquiposAsync(FiltroEquipos filtro, CancellationToken cancellationToken)
    {
        UltimoFiltroEquipos = filtro;
        return Task.FromResult(new Paginado<EquipoDto>([], 0, filtro.Pagina, filtro.TamanoPagina));
    }

    public Task<EquipoDto?> ObtenerEquipoAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(_equipos.Equipos.FirstOrDefault(equipo => equipo.Id == id)?.ADto());

    public Task<Paginado<PrestamoDto>> ListarPrestamosAsync(FiltroPrestamos filtro, DateOnly hoy, CancellationToken cancellationToken)
    {
        UltimoFiltroPrestamos = filtro;
        return Task.FromResult(new Paginado<PrestamoDto>([], 0, filtro.Pagina, filtro.TamanoPagina));
    }

    public Task<PrestamoDto?> ObtenerPrestamoAsync(Guid id, DateOnly hoy, CancellationToken cancellationToken)
    {
        var prestamo = _prestamos.Prestamos.FirstOrDefault(p => p.Id == id);
        if (prestamo is null)
        {
            return Task.FromResult<PrestamoDto?>(null);
        }
        var equipo = _equipos.Equipos.First(e => e.Id == prestamo.EquipoId);
        var usuario = _usuarios.Usuarios.First(u => u.Id == prestamo.UsuarioId);
        var aprobador = _usuarios.Usuarios.FirstOrDefault(u => u.Id == prestamo.AprobadoPorId);
        return Task.FromResult<PrestamoDto?>(new PrestamoDto(
            prestamo.Id, equipo.Id, equipo.CodigoPatrimonial, equipo.Nombre, usuario.Id, usuario.NombreCompleto, usuario.Area,
            prestamo.FechaPrestamo, prestamo.FechaDevolucion, prestamo.FechaDevolucionReal, prestamo.Estado.ToString(),
            prestamo.Observacion, prestamo.AprobadoPorId, aprobador?.NombreCompleto, prestamo.EstaVencido(hoy)));
    }

    public Task<DashboardDto> ObtenerDashboardAsync(CancellationToken cancellationToken) =>
        Task.FromResult(new DashboardDto(0, 0, 0, 0, 0, null, 0));

    public Task<IReadOnlyList<EquiposPorEstadoDto>> EquiposPorEstadoAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<EquiposPorEstadoDto>>([]);

    public Task<IReadOnlyList<EquipoMasUtilizadoDto>> EquiposMasUtilizadosAsync(int limite, CancellationToken cancellationToken)
    {
        UltimoLimite = limite;
        return Task.FromResult<IReadOnlyList<EquipoMasUtilizadoDto>>([]);
    }

    public Task<IReadOnlyList<PrestamosPorAreaDto>> PrestamosPorAreaAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<PrestamosPorAreaDto>>([]);

    public Task<Paginado<MovimientoDto>> ListarMovimientosAsync(FiltroMovimientos filtro, CancellationToken cancellationToken)
    {
        UltimoFiltroMovimientos = filtro;
        return Task.FromResult(new Paginado<MovimientoDto>([], 0, filtro.Pagina, filtro.TamanoPagina));
    }
}

/// <summary>Hasher trivial y determinista que registra cada verificación.</summary>
public sealed class FakePasswordHasher : IPasswordHasher
{
    private const string Prefijo = "fake-hash:";

    public List<string> HashesVerificados { get; } = new();

    public string Hash(string contrasena) => Prefijo + contrasena;

    public bool Verificar(string contrasena, string hash)
    {
        HashesVerificados.Add(hash);
        return hash == Prefijo + contrasena;
    }
}

public sealed class FakeTokenGenerator : ITokenGenerator
{
    public static readonly DateTime Expiracion = new(2026, 11, 3, 13, 0, 0, DateTimeKind.Utc);

    public int Llamadas { get; private set; }

    /// <summary>El inicio de sesión con el que se pidió la última renovación (null si solo hubo logins).</summary>
    public DateTime? InicioRecibido { get; private set; }

    public TimeSpan DuracionMaximaDeSesion { get; init; } = TimeSpan.FromMinutes(720);

    public (string token, DateTime expiraEn) Generar(Usuario usuario)
    {
        Llamadas++;
        return ($"token-de-{usuario.Correo}", Expiracion);
    }

    public (string token, DateTime expiraEn) Generar(Usuario usuario, DateTime inicioDeSesion)
    {
        Llamadas++;
        InicioRecibido = inicioDeSesion;
        return ($"token-renovado-de-{usuario.Correo}", Expiracion);
    }
}

/// <summary>Reloj que solo avanza cuando la prueba lo mueve.</summary>
public sealed class RelojFijoDeSesion : TimeProvider
{
    public static readonly DateTimeOffset Inicio = new(2026, 11, 3, 12, 0, 0, TimeSpan.Zero);

    public DateTimeOffset Ahora { get; set; } = Inicio;

    public override DateTimeOffset GetUtcNow() => Ahora;
}
