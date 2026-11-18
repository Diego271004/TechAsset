using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Exceptions;
using TechAsset.Infrastructure.Persistence;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>Contrato entre el mapeo explícito de EF Core y los scripts SQL (la única fuente del esquema), y traducción de errores.</summary>
[Collection(ColeccionBd.Nombre)]
public class EsquemaYTraductorTests : IAsyncLifetime
{
    private readonly ServiceProvider _servicios = EntornoBd.Disponible ? EntornoBd.CrearServicios() : new ServiceCollection().BuildServiceProvider();

    public Task InitializeAsync() => EntornoBd.Disponible ? LimpiezaBd.LimpiarAsync() : Task.CompletedTask;

    public async Task DisposeAsync()
    {
        if (EntornoBd.Disponible)
        {
            await LimpiezaBd.LimpiarAsync();
        }
        await _servicios.DisposeAsync();
    }

    [FactBd]
    public async Task El_mapeo_de_EF_coincide_columna_por_columna_con_las_tablas_de_los_scripts()
    {
        using var alcance = _servicios.CreateScope();
        var contexto = alcance.ServiceProvider.GetRequiredService<TechAssetDbContext>();
        var tablas = contexto.Model.GetEntityTypes().Select(tipo => tipo.GetTableName()!).OrderBy(nombre => nombre).ToArray();

        Assert.Equal(["equipos", "movimientos", "prestamos", "usuarios"], tablas);
        foreach (var tipo in contexto.Model.GetEntityTypes())
        {
            var tabla = tipo.GetTableName()!;
            var mapeadas = tipo.GetProperties().Select(propiedad => propiedad.GetColumnName()).Where(columna => columna != "xmin").OrderBy(c => c).ToArray();
            var reales = (await EntornoBd.ConsultarComoAdminAsync(
                    $"SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '{tabla}' ORDER BY column_name"))
                .Select(fila => (string)fila[0]!).ToArray();

            Assert.Equal(reales, mapeadas);
        }
    }

    [FactBd]
    public async Task Cada_entidad_se_lee_de_la_base_sin_errores_de_mapeo()
    {
        using var alcance = _servicios.CreateScope();
        var contexto = alcance.ServiceProvider.GetRequiredService<TechAssetDbContext>();

        Assert.True(await contexto.Usuarios.AsNoTracking().CountAsync() >= 12);
        Assert.True(await contexto.Equipos.AsNoTracking().CountAsync() >= 30);
        Assert.True(await contexto.Prestamos.AsNoTracking().CountAsync() >= 29);
        Assert.NotNull(await contexto.Prestamos.AsNoTracking().FirstAsync(p => p.FechaDevolucionReal != null));
        Assert.NotNull(await contexto.Prestamos.AsNoTracking().FirstAsync(p => p.AprobadoPorId != null));
        _ = await contexto.Movimientos.AsNoTracking().CountAsync();
    }

    [FactBd]
    public async Task Un_usuario_se_guarda_y_se_lee_con_todos_sus_campos()
    {
        var creado = await DatosTst.UsuarioAsync(_servicios, Domain.Enums.RolUsuario.ResponsableTecnologia, habilitado: false);

        using var alcance = _servicios.CreateScope();
        var leido = await alcance.ServiceProvider.GetRequiredService<IUsuarioRepository>().ObtenerPorIdAsync(creado.Id, CancellationToken.None);

        Assert.NotNull(leido);
        Assert.Equal((creado.Nombres, creado.Apellidos, creado.Correo, creado.Area, Domain.Enums.RolUsuario.ResponsableTecnologia, false),
            (leido.Nombres, leido.Apellidos, leido.Correo, leido.Area, leido.Rol, leido.Habilitado));
    }

    [FactBd]
    public async Task RN08_un_correo_repetido_lo_rechaza_la_base_y_llega_como_regla_de_negocio()
    {
        var existente = await DatosTst.UsuarioAsync(_servicios);
        using var alcance = _servicios.CreateScope();
        var repetido = Usuario.Crear("Otro", "Usuario", existente.Correo, "Área", Domain.Enums.RolUsuario.Colaborador, DatosTst.HashDeRelleno);
        alcance.ServiceProvider.GetRequiredService<IUsuarioRepository>().Agregar(repetido);

        var error = await Assert.ThrowsAsync<ReglaDeNegocioException>(
            () => alcance.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None));

        Assert.Equal(CodigosRegla.Rn08, error.Codigo);
    }

    [FactBd]
    public async Task RN07_un_codigo_repetido_lo_rechaza_la_base_y_llega_como_regla_de_negocio()
    {
        var existente = await DatosTst.EquipoAsync(_servicios);
        using var alcance = _servicios.CreateScope();
        alcance.ServiceProvider.GetRequiredService<IEquipoRepository>()
            .Agregar(Equipo.Registrar(existente.CodigoPatrimonial, "Otro", "Monitores", "HP"));

        var error = await Assert.ThrowsAsync<ReglaDeNegocioException>(
            () => alcance.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None));

        Assert.Equal(CodigosRegla.Rn07, error.Codigo);
    }

    [FactBd]
    public async Task La_version_xmin_del_equipo_cambia_al_actualizarlo_y_una_edicion_vieja_se_rechaza()
    {
        var equipo = await DatosTst.EquipoAsync(_servicios);
        using var alcanceA = _servicios.CreateScope();
        using var alcanceB = _servicios.CreateScope();
        var a = (await alcanceA.ServiceProvider.GetRequiredService<IEquipoRepository>().ObtenerPorIdAsync(equipo.Id, CancellationToken.None))!;
        var b = (await alcanceB.ServiceProvider.GetRequiredService<IEquipoRepository>().ObtenerPorIdAsync(equipo.Id, CancellationToken.None))!;
        a.ActualizarDatos("Nombre A", "Laptops", "Dell");
        b.ActualizarDatos("Nombre B", "Laptops", "Dell");
        await alcanceA.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);

        var error = await Assert.ThrowsAsync<ReglaDeNegocioException>(
            () => alcanceB.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None));

        Assert.Equal(CodigosRegla.Concurrencia, error.Codigo);
        Assert.Equal("Nombre A", (string)(await EntornoBd.ConsultarComoAdminAsync($"SELECT nombre FROM equipos WHERE id = '{equipo.Id}'"))[0][0]!);
    }

    [FactBd]
    public async Task El_trigger_de_equipos_rechaza_Mantenimiento_y_Baja_con_un_prestamo_activo()
    {
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitud = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        await EntornoBd.EjecutarComoAdminAsync(
            $"UPDATE prestamos SET estado = 'Activo', aprobado_por = '{responsable.Id}' WHERE id = '{solicitud.Id}'");
        using var alcance = _servicios.CreateScope();
        var contexto = alcance.ServiceProvider.GetRequiredService<TechAssetDbContext>();

        var aMantenimiento = await Assert.ThrowsAsync<PostgresException>(
            () => contexto.Database.ExecuteSqlRawAsync($"UPDATE equipos SET estado = 'Mantenimiento' WHERE id = '{equipo.Id}'"));
        var aBaja = await Assert.ThrowsAsync<PostgresException>(
            () => contexto.Database.ExecuteSqlRawAsync($"UPDATE equipos SET estado = 'Baja' WHERE id = '{equipo.Id}'"));

        Assert.Equal(("EQ001", "EQ002"), (aMantenimiento.SqlState, aBaja.SqlState));
        Assert.Equal("Disponible", await DatosTst.EstadoDeEquipoAsync(equipo.Id));
    }

    [Theory]
    [InlineData("RN002", CodigosRegla.Rn02)]
    [InlineData("RN003", CodigosRegla.Rn03)]
    [InlineData("EQ001", CodigosRegla.EquipoConPrestamoActivo)]
    [InlineData("EQ002", CodigosRegla.EquipoConPrestamoActivo)]
    public void Los_errores_propios_de_los_triggers_se_traducen_a_su_regla(string sqlState, string codigo)
    {
        var error = new DbUpdateException("x", Postgres(sqlState));

        Assert.Equal(codigo, TraductorDeErroresBd.Traducir(error)!.Codigo);
    }

    [Theory]
    [InlineData("ux_prestamos_equipo_activo", CodigosRegla.Rn01)]
    [InlineData("uq_equipos_codigo", CodigosRegla.Rn07)]
    [InlineData("uq_usuarios_correo", CodigosRegla.Rn08)]
    [InlineData("ck_prestamos_rn04_devolucion_posterior", CodigosRegla.Rn04)]
    [InlineData("ck_prestamos_devolucion_real", CodigosRegla.Rn04)]
    [InlineData("ck_prestamos_rn10_observacion_al_devolver", CodigosRegla.Rn10)]
    public void Las_restricciones_con_nombre_se_traducen_a_su_regla(string restriccion, string codigo)
    {
        var error = new DbUpdateException("x", Postgres("23505", restriccion));

        Assert.Equal(codigo, TraductorDeErroresBd.Traducir(error)!.Codigo);
    }

    [Fact]
    public void Un_conflicto_de_version_se_traduce_a_concurrencia_y_lo_desconocido_no_se_traduce()
    {
        Assert.Equal(CodigosRegla.Concurrencia, TraductorDeErroresBd.Traducir(new DbUpdateConcurrencyException("x"))!.Codigo);
        Assert.Null(TraductorDeErroresBd.Traducir(new DbUpdateException("x", Postgres("23503", "fk_otra"))));
        Assert.Null(TraductorDeErroresBd.Traducir(new InvalidOperationException("detalle interno")));
    }

    private static PostgresException Postgres(string sqlState, string? restriccion = null) =>
        new("mensaje", "ERROR", "ERROR", sqlState, constraintName: restriccion);

    /// <summary>RN-06: un equipo (o un usuario) con historial de préstamos no se elimina. Dos defensas, probadas por separado.</summary>
    [FactBd]
    public async Task RN06_un_equipo_y_un_usuario_con_historial_no_se_pueden_borrar_ni_con_el_rol_de_la_aplicacion_ni_con_el_administrador()
    {
        var equipos = await EntornoBd.ContarAsync("SELECT count(*) FROM equipos");
        var usuarios = await EntornoBd.ContarAsync("SELECT count(*) FROM usuarios");
        var borrarEquipo = "DELETE FROM equipos WHERE id = (SELECT equipo_id FROM prestamos LIMIT 1)";
        var borrarUsuario = "DELETE FROM usuarios WHERE id = (SELECT usuario_id FROM prestamos LIMIT 1)";

        // 1) El rol de la aplicación no tiene permiso DELETE (S-08): 42501.
        foreach (var sql in new[] { borrarEquipo, borrarUsuario })
        {
            await using var conexion = new NpgsqlConnection(EntornoBd.AplicacionObligatoria);
            await conexion.OpenAsync();
            await using var comando = new NpgsqlCommand(sql, conexion);
            var error = await Assert.ThrowsAsync<PostgresException>(() => comando.ExecuteNonQueryAsync());
            Assert.Equal("42501", error.SqlState);
        }

        // 2) Aun con privilegios de administración, la clave foránea ON DELETE RESTRICT lo impide: 23001.
        foreach (var sql in new[] { borrarEquipo, borrarUsuario })
        {
            var error = await Assert.ThrowsAsync<PostgresException>(() => EntornoBd.EjecutarComoAdminAsync(sql));
            Assert.Equal("23001", error.SqlState);
        }

        Assert.Equal(equipos, await EntornoBd.ContarAsync("SELECT count(*) FROM equipos"));
        Assert.Equal(usuarios, await EntornoBd.ContarAsync("SELECT count(*) FROM usuarios"));
    }
}
