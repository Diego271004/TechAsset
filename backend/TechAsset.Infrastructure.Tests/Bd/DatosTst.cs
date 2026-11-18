using Microsoft.Extensions.DependencyInjection;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>Crea filas de prueba (marcadas con «tst.» y «TST-») con el sistema real: repositorios y unidad de trabajo.</summary>
public static class DatosTst
{
    // Un hash con el formato exigido por ck_usuarios_hash_bcrypt; no es de ninguna contraseña real.
    public static readonly string HashDeRelleno = "$2a$11$" + new string('a', 53);

    public static async Task<Usuario> UsuarioAsync(IServiceProvider servicios, RolUsuario rol = RolUsuario.Colaborador, bool habilitado = true)
    {
        using var alcance = servicios.CreateScope();
        var usuario = Usuario.Crear("Prueba", "Automática", LimpiezaBd.CorreoUnico(), "Área de pruebas", rol, HashDeRelleno, habilitado);
        alcance.ServiceProvider.GetRequiredService<IUsuarioRepository>().Agregar(usuario);
        await alcance.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);
        return usuario;
    }

    public static async Task<Equipo> EquipoAsync(IServiceProvider servicios, string categoria = "Laptops")
    {
        using var alcance = servicios.CreateScope();
        var equipo = Equipo.Registrar(LimpiezaBd.CodigoUnico(), "Equipo de prueba", categoria, "Dell");
        alcance.ServiceProvider.GetRequiredService<IEquipoRepository>().Agregar(equipo);
        await alcance.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);
        return equipo;
    }

    public static async Task<Prestamo> SolicitudAsync(IServiceProvider servicios, Equipo equipo, Usuario usuario, int dias = 7)
    {
        using var alcance = servicios.CreateScope();
        var reloj = alcance.ServiceProvider.GetRequiredService<IReloj>();
        var prestamo = Prestamo.Solicitar(usuario.Id, equipo.Id, reloj.Hoy, reloj.Hoy.AddDays(dias), reloj.Hoy, reloj.Ahora);
        alcance.ServiceProvider.GetRequiredService<IPrestamoRepository>().Agregar(prestamo);
        await alcance.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);
        return prestamo;
    }

    public static Task<string> EstadoDeEquipoAsync(Guid id) =>
        EntornoBd.ConsultarComoAdminAsync($"SELECT estado FROM equipos WHERE id = '{id}'").ContinueWith(t => (string)t.Result[0][0]!);

    public static Task<string> EstadoDePrestamoAsync(Guid id) =>
        EntornoBd.ConsultarComoAdminAsync($"SELECT estado FROM prestamos WHERE id = '{id}'").ContinueWith(t => (string)t.Result[0][0]!);

    public static Task<long> MovimientosDeAsync(Guid entidadId) =>
        EntornoBd.ContarAsync($"SELECT count(*) FROM movimientos WHERE entidad_id = '{entidadId}'");
}
