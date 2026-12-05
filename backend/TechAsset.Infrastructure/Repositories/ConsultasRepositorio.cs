using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Persistence;

namespace TechAsset.Infrastructure.Repositories;

/// <summary>
/// Listados y reportes de solo lectura, calculados con consultas en la base: filtros, búsqueda (ILIKE) y paginación
/// se aplican en el servidor. «Uso» y «total de préstamos» cuentan solo Activo y Devuelto (S-20).
/// </summary>
public sealed class ConsultasRepositorio : IConsultasRepositorio
{
    private readonly TechAssetDbContext _contexto;

    public ConsultasRepositorio(TechAssetDbContext contexto) => _contexto = contexto;

    private IQueryable<Usuario> Usuarios => _contexto.Usuarios.AsNoTracking();
    private IQueryable<Equipo> Equipos => _contexto.Equipos.AsNoTracking();
    private IQueryable<Prestamo> Prestamos => _contexto.Prestamos.AsNoTracking();

    /// <summary>Préstamos efectivos: los que cuentan para «uso» y «total de préstamos» (S-20).</summary>
    private IQueryable<Prestamo> PrestamosEfectivos =>
        Prestamos.Where(prestamo => prestamo.Estado == EstadoPrestamo.Activo || prestamo.Estado == EstadoPrestamo.Devuelto);

    // ---------------------------------------------------------------- usuarios

    public async Task<Paginado<UsuarioDto>> ListarUsuariosAsync(FiltroUsuarios filtro, CancellationToken cancellationToken)
    {
        var consulta = Usuarios;
        if (filtro.Texto is { } texto)
        {
            var patron = Patron(texto);
            consulta = consulta.Where(usuario =>
                EF.Functions.ILike(usuario.Nombres + " " + usuario.Apellidos, patron, "\\") || EF.Functions.ILike(usuario.Correo, patron, "\\"));
        }
        if (TextosDominio.TryRol(filtro.Rol, out var rol))
        {
            consulta = consulta.Where(usuario => usuario.Rol == rol);
        }
        if (filtro.Habilitado is { } habilitado)
        {
            consulta = consulta.Where(usuario => usuario.Habilitado == habilitado);
        }
        if (filtro.Area is { } area)
        {
            var patronArea = Patron(area);
            consulta = consulta.Where(usuario => EF.Functions.ILike(usuario.Area, patronArea, "\\"));
        }

        var descendente = Orden.EsDescendente(filtro.Direccion);
        var ordenada = filtro.Orden switch
        {
            "correo" => Ordenar(consulta, usuario => usuario.Correo, descendente),
            "rol" => Ordenar(consulta, usuario => usuario.Rol, descendente),
            "area" => Ordenar(consulta, usuario => usuario.Area, descendente),
            "estado" => Ordenar(consulta, usuario => usuario.Habilitado, descendente),
            "nombre" when descendente => consulta.OrderByDescending(usuario => usuario.Apellidos).ThenByDescending(usuario => usuario.Nombres),
            _ => consulta.OrderBy(usuario => usuario.Apellidos).ThenBy(usuario => usuario.Nombres),
        };
        return await PaginarAsync(
            ordenada.ThenBy(usuario => usuario.Id), filtro.Pagina, filtro.TamanoPagina, usuario => usuario.ADto(), cancellationToken);
    }

    public async Task<UsuarioDto?> ObtenerUsuarioAsync(Guid id, CancellationToken cancellationToken) =>
        (await Usuarios.FirstOrDefaultAsync(usuario => usuario.Id == id, cancellationToken))?.ADto();

    public async Task<IReadOnlyList<ColaboradorDto>> ListarColaboradoresAsync(string? texto, int limite, CancellationToken cancellationToken)
    {
        var colaboradores = Usuarios.Where(usuario => usuario.Rol == RolUsuario.Colaborador && usuario.Habilitado);
        if (texto is not null)
        {
            var patron = Patron(texto);
            colaboradores = colaboradores.Where(usuario =>
                EF.Functions.ILike(usuario.Nombres + " " + usuario.Apellidos, patron, "\\") || EF.Functions.ILike(usuario.Correo, patron, "\\"));
        }
        var filas = await colaboradores.OrderBy(usuario => usuario.Apellidos).ThenBy(usuario => usuario.Nombres).ThenBy(usuario => usuario.Id)
            .Take(limite).ToListAsync(cancellationToken);
        return filas.Select(usuario => new ColaboradorDto(usuario.Id, usuario.NombreCompleto, usuario.Correo, usuario.Area)).ToList();
    }

    // ---------------------------------------------------------------- equipos

    public async Task<Paginado<EquipoDto>> ListarEquiposAsync(FiltroEquipos filtro, CancellationToken cancellationToken)
    {
        var consulta = Equipos;
        if (filtro.Texto is { } texto)
        {
            var patron = Patron(texto);
            consulta = consulta.Where(equipo =>
                EF.Functions.ILike(equipo.CodigoPatrimonial, patron, "\\") || EF.Functions.ILike(equipo.Nombre, patron, "\\")
                || EF.Functions.ILike(equipo.Marca, patron, "\\"));
        }
        if (TextosDominio.TryEstadoEquipo(filtro.Estado, out var estado))
        {
            consulta = consulta.Where(equipo => equipo.Estado == estado);
        }
        if (!string.IsNullOrEmpty(filtro.Categoria))
        {
            consulta = consulta.Where(equipo => equipo.Categoria == filtro.Categoria);
        }
        if (filtro.Marca is { } marca)
        {
            var patronMarca = Patron(marca);
            consulta = consulta.Where(equipo => EF.Functions.ILike(equipo.Marca, patronMarca, "\\"));
        }

        var descendente = Orden.EsDescendente(filtro.Direccion);
        var ordenada = filtro.Orden switch
        {
            "nombre" => Ordenar(consulta, equipo => equipo.Nombre, descendente),
            "categoria" => Ordenar(consulta, equipo => equipo.Categoria, descendente),
            "marca" => Ordenar(consulta, equipo => equipo.Marca, descendente),
            "estado" => Ordenar(consulta, equipo => equipo.Estado, descendente),
            _ => Ordenar(consulta, equipo => equipo.CodigoPatrimonial, descendente),
        };
        return await PaginarAsync(
            ordenada.ThenBy(equipo => equipo.Id), filtro.Pagina, filtro.TamanoPagina, equipo => equipo.ADto(), cancellationToken);
    }

    public async Task<EquipoDto?> ObtenerEquipoAsync(Guid id, CancellationToken cancellationToken) =>
        (await Equipos.FirstOrDefaultAsync(equipo => equipo.Id == id, cancellationToken))?.ADto();

    // ---------------------------------------------------------------- préstamos

    // Fila intermedia: se filtra y se ordena sobre la entidad (con sus enumerados) y el DTO se arma en memoria.
    private sealed class FilaPrestamo
    {
        public required Prestamo Prestamo { get; init; }
        public required string CodigoPatrimonial { get; init; }
        public required string EquipoNombre { get; init; }
        public required string UsuarioNombre { get; init; }
        public required string UsuarioArea { get; init; }
        public string? AprobadoPorNombre { get; init; }
    }

    public async Task<Paginado<PrestamoDto>> ListarPrestamosAsync(FiltroPrestamos filtro, DateOnly hoy, CancellationToken cancellationToken)
    {
        var prestamos = Prestamos;
        if (filtro.SoloActivos)
        {
            prestamos = prestamos.Where(prestamo => prestamo.Estado == EstadoPrestamo.Activo);
        }
        if (TextosDominio.TryEstadoPrestamo(filtro.Estado, out var estado))
        {
            prestamos = prestamos.Where(prestamo => prestamo.Estado == estado);
        }
        if (filtro.EquipoId is { } equipoId)
        {
            prestamos = prestamos.Where(prestamo => prestamo.EquipoId == equipoId);
        }
        if (filtro.UsuarioId is { } usuarioId)
        {
            prestamos = prestamos.Where(prestamo => prestamo.UsuarioId == usuarioId);
        }
        if (filtro.Desde is { } desde)
        {
            prestamos = prestamos.Where(prestamo => prestamo.FechaPrestamo >= desde);
        }
        if (filtro.Hasta is { } hasta)
        {
            prestamos = prestamos.Where(prestamo => prestamo.FechaPrestamo <= hasta);
        }

        var filas = Filas(prestamos);
        if (filtro.Texto is { } texto)
        {
            var patron = Patron(texto);
            filas = filas.Where(fila =>
                EF.Functions.ILike(fila.CodigoPatrimonial, patron, "\\") || EF.Functions.ILike(fila.EquipoNombre, patron, "\\")
                || EF.Functions.ILike(fila.UsuarioNombre, patron, "\\"));
        }

        // Sin orden pedido: los activos, los que vencen antes primero; el resto, del más reciente al más antiguo.
        var vencimientoPrimero = filtro.SoloActivos || estado == EstadoPrestamo.Activo;
        var descendente = filtro.Orden is null ? !vencimientoPrimero : Orden.EsDescendente(filtro.Direccion);
        var ordenadas = filtro.Orden switch
        {
            "fechaDevolucion" => Ordenar(filas, fila => fila.Prestamo.FechaDevolucion, descendente),
            "equipo" => Ordenar(filas, fila => fila.CodigoPatrimonial, descendente),
            "persona" => Ordenar(filas, fila => fila.UsuarioNombre, descendente),
            "estado" => Ordenar(filas, fila => fila.Prestamo.Estado, descendente),
            "fechaPrestamo" => Ordenar(filas, fila => fila.Prestamo.FechaPrestamo, descendente),
            _ => vencimientoPrimero
                ? Ordenar(filas, fila => fila.Prestamo.FechaDevolucion, false)
                : Ordenar(filas, fila => fila.Prestamo.FechaPrestamo, true),
        };
        return await PaginarAsync(ordenadas.ThenBy(fila => fila.Prestamo.Id), filtro.Pagina, filtro.TamanoPagina, fila => ADto(fila, hoy), cancellationToken);
    }

    public async Task<PrestamoDto?> ObtenerPrestamoAsync(Guid id, DateOnly hoy, CancellationToken cancellationToken)
    {
        var fila = await Filas(Prestamos.Where(prestamo => prestamo.Id == id)).FirstOrDefaultAsync(cancellationToken);
        return fila is null ? null : ADto(fila, hoy);
    }

    private IQueryable<FilaPrestamo> Filas(IQueryable<Prestamo> prestamos) =>
        from prestamo in prestamos
        join equipo in Equipos on prestamo.EquipoId equals equipo.Id
        join usuario in Usuarios on prestamo.UsuarioId equals usuario.Id
        select new FilaPrestamo
        {
            Prestamo = prestamo,
            CodigoPatrimonial = equipo.CodigoPatrimonial,
            EquipoNombre = equipo.Nombre,
            UsuarioNombre = usuario.Nombres + " " + usuario.Apellidos,
            UsuarioArea = usuario.Area,
            AprobadoPorNombre = Usuarios.Where(aprobador => aprobador.Id == prestamo.AprobadoPorId)
                .Select(aprobador => aprobador.Nombres + " " + aprobador.Apellidos).FirstOrDefault(),
        };

    private static PrestamoDto ADto(FilaPrestamo fila, DateOnly hoy)
    {
        var prestamo = fila.Prestamo;
        return new PrestamoDto(
            prestamo.Id, prestamo.EquipoId, fila.CodigoPatrimonial, fila.EquipoNombre, prestamo.UsuarioId, fila.UsuarioNombre,
            fila.UsuarioArea, prestamo.FechaPrestamo, prestamo.FechaDevolucion, prestamo.FechaDevolucionReal, prestamo.Estado.ToString(),
            prestamo.Observacion, prestamo.AprobadoPorId, fila.AprobadoPorNombre, prestamo.EstaVencido(hoy));
    }

    // ---------------------------------------------------------------- reportes

    public async Task<DashboardDto> ObtenerDashboardAsync(CancellationToken cancellationToken)
    {
        var porEstado = await EquiposPorEstadoAsync(cancellationToken);
        int Total(EstadoEquipo estado) => porEstado.First(fila => fila.Estado == estado.ToString()).Total;

        var areas = await PrestamosPorAreaAsync(cancellationToken);
        var mayor = areas.FirstOrDefault();
        return new DashboardDto(
            porEstado.Sum(fila => fila.Total),
            Total(EstadoEquipo.Disponible),
            Total(EstadoEquipo.Prestado),
            Total(EstadoEquipo.Mantenimiento),
            await PrestamosEfectivos.CountAsync(cancellationToken),
            mayor?.Area,
            mayor?.TotalPrestamos ?? 0);
    }

    public async Task<IReadOnlyList<EquiposPorEstadoDto>> EquiposPorEstadoAsync(CancellationToken cancellationToken)
    {
        var cuentas = await Equipos.GroupBy(equipo => equipo.Estado)
            .Select(grupo => new { Estado = grupo.Key, Total = grupo.Count() })
            .ToListAsync(cancellationToken);
        // Los cuatro estados siempre aparecen, aunque no tengan equipos.
        return Enum.GetValues<EstadoEquipo>()
            .Select(estado => new EquiposPorEstadoDto(estado.ToString(), cuentas.FirstOrDefault(c => c.Estado == estado)?.Total ?? 0))
            .ToList();
    }

    public async Task<IReadOnlyList<EquipoMasUtilizadoDto>> EquiposMasUtilizadosAsync(int limite, CancellationToken cancellationToken) =>
        await (from prestamo in PrestamosEfectivos
               join equipo in Equipos on prestamo.EquipoId equals equipo.Id
               group prestamo by new { equipo.Id, equipo.CodigoPatrimonial, equipo.Nombre, equipo.Categoria } into grupo
               orderby grupo.Count() descending, grupo.Key.CodigoPatrimonial
               select new EquipoMasUtilizadoDto(
                   grupo.Key.Id, grupo.Key.CodigoPatrimonial, grupo.Key.Nombre, grupo.Key.Categoria, grupo.Count()))
            .Take(limite)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<PrestamosPorAreaDto>> PrestamosPorAreaAsync(CancellationToken cancellationToken) =>
        await (from prestamo in PrestamosEfectivos
               join usuario in Usuarios on prestamo.UsuarioId equals usuario.Id
               group prestamo by usuario.Area into grupo
               orderby grupo.Count() descending, grupo.Key
               select new PrestamosPorAreaDto(grupo.Key, grupo.Count()))
            .ToListAsync(cancellationToken);

    public async Task<Paginado<MovimientoDto>> ListarMovimientosAsync(FiltroMovimientos filtro, CancellationToken cancellationToken)
    {
        var movimientos = _contexto.Movimientos.AsNoTracking();
        if (TextosDominio.TryEntidad(filtro.Entidad, out var entidad))
        {
            movimientos = movimientos.Where(movimiento => movimiento.Entidad == entidad);
        }
        if (filtro.ActorId is { } actorId)
        {
            movimientos = movimientos.Where(movimiento => movimiento.ActorId == actorId);
        }
        if (filtro.Desde is { } desde)
        {
            var inicio = RelojLima.InicioDelDia(desde);
            movimientos = movimientos.Where(movimiento => movimiento.FechaHora >= inicio);
        }
        // Con hasta = 9999-12-31 no hay día siguiente: el filtro no limita nada y se omite (antes, AddDays desbordaba en 500).
        if (filtro.Hasta is { } hasta && hasta < DateOnly.MaxValue)
        {
            var fin = RelojLima.InicioDelDia(hasta.AddDays(1));
            movimientos = movimientos.Where(movimiento => movimiento.FechaHora < fin);
        }

        var consulta = from movimiento in movimientos
                       join actor in Usuarios on movimiento.ActorId equals actor.Id
                       select new FilaMovimiento { Movimiento = movimiento, ActorNombre = actor.Nombres + " " + actor.Apellidos };
        if (filtro.Texto is { } texto)
        {
            var patron = Patron(texto);
            consulta = consulta.Where(fila =>
                EF.Functions.ILike(fila.Movimiento.Accion, patron, "\\") || EF.Functions.ILike(fila.ActorNombre, patron, "\\")
                || (fila.Movimiento.Detalle != null && EF.Functions.ILike(fila.Movimiento.Detalle, patron, "\\")));
        }
        var descendente = filtro.Orden is null || filtro.Orden == "fecha" ? filtro.Direccion is null || Orden.EsDescendente(filtro.Direccion) : Orden.EsDescendente(filtro.Direccion);
        var ordenada = filtro.Orden switch
        {
            "actor" => Ordenar(consulta, fila => fila.ActorNombre, descendente),
            "entidad" => Ordenar(consulta, fila => fila.Movimiento.Entidad, descendente),
            "accion" => Ordenar(consulta, fila => fila.Movimiento.Accion, descendente),
            _ => Ordenar(consulta, fila => fila.Movimiento.FechaHora, descendente),
        };
        return await PaginarAsync(
            ordenada.ThenBy(fila => fila.Movimiento.Id), filtro.Pagina, filtro.TamanoPagina,
            fila => new MovimientoDto(
                fila.Movimiento.Id, fila.Movimiento.FechaHora, fila.Movimiento.ActorId, fila.ActorNombre, fila.Movimiento.Entidad.ToString(),
                fila.Movimiento.EntidadId, fila.Movimiento.Accion, fila.Movimiento.EstadoAnterior, fila.Movimiento.EstadoNuevo,
                fila.Movimiento.Detalle),
            cancellationToken);
    }

    private sealed class FilaMovimiento
    {
        public required Movimiento Movimiento { get; init; }
        public required string ActorNombre { get; init; }
    }

    // ---------------------------------------------------------------- utilidades

    private static IOrderedQueryable<T> Ordenar<T, TClave>(IQueryable<T> consulta, Expression<Func<T, TClave>> clave, bool descendente) =>
        descendente ? consulta.OrderByDescending(clave) : consulta.OrderBy(clave);

    /// <summary>Patrón de ILIKE «contiene»: escapa % _ y \ para que la búsqueda sea literal.</summary>
    private static string Patron(string texto) =>
        "%" + texto.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";

    private static async Task<Paginado<TSalida>> PaginarAsync<TEntrada, TSalida>(
        IQueryable<TEntrada> consulta, int pagina, int tamano, Func<TEntrada, TSalida> mapear, CancellationToken cancellationToken)
    {
        var total = await consulta.CountAsync(cancellationToken);
        var filas = await consulta.Skip((pagina - 1) * tamano).Take(tamano).ToListAsync(cancellationToken);
        return new Paginado<TSalida>(filas.Select(mapear).ToList(), total, pagina, tamano);
    }
}
