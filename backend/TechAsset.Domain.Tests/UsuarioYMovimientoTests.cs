using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Tests;

public class UsuarioYMovimientoTests
{
    private const string Hash = "$2a$11$hash-de-prueba";

    private static Usuario Crear(RolUsuario rol, string correo = "persona@innovatech.com.pe", bool habilitado = true) =>
        Usuario.Crear("Persona", "De Prueba", correo, "Tecnología", rol, Hash, habilitado);

    private static ReglaDeNegocioException Falla(Action accion) => Assert.Throws<ReglaDeNegocioException>(accion);

    [Fact]
    public void RN08_el_correo_se_guarda_normalizado()
    {
        var usuario = Crear(RolUsuario.Colaborador, "  Ana.TORRES@Innovatech.com.pe ");

        Assert.Equal("ana.torres@innovatech.com.pe", usuario.Correo);
        Assert.Equal("Persona De Prueba", usuario.NombreCompleto);
    }

    [Fact]
    public void Crear_sin_correo_o_sin_hash_falla()
    {
        Assert.Equal(CodigosRegla.Rn08, Falla(() => Crear(RolUsuario.Colaborador, "   ")).Codigo);
        Assert.Throws<ArgumentException>(() => Usuario.Crear("A", "B", "a@innovatech.com.pe", "X", RolUsuario.Colaborador, " "));
    }

    [Theory]
    [InlineData(null, "Apellido", "Area", "Ingresa los nombres")]
    [InlineData("Nombre", "", "Area", "Ingresa los apellidos")]
    [InlineData("Nombre", "Apellido", " ", "Ingresa el área")]
    public void Los_textos_obligatorios_usan_los_mensajes_de_la_fuente_unica(string? nombres, string? apellidos, string? area, string inicio)
    {
        var error = Falla(() => Usuario.Crear(nombres, apellidos, "a@innovatech.com.pe", area, RolUsuario.Colaborador, Hash));

        Assert.StartsWith(inicio, error.Message);
    }

    [Fact]
    public void RN09_un_Administrador_habilitado_deshabilita_a_otro_usuario()
    {
        var administrador = Crear(RolUsuario.Administrador, "carla@innovatech.com.pe");
        var colaborador = Crear(RolUsuario.Colaborador);

        colaborador.Deshabilitar(administrador, esUltimoAdministradorHabilitado: false);

        Assert.False(colaborador.Habilitado);
    }

    [Theory]
    [InlineData(RolUsuario.ResponsableTecnologia)]
    [InlineData(RolUsuario.Colaborador)]
    public void RN09_solo_el_Administrador_deshabilita(RolUsuario rolDelActor)
    {
        var actor = Crear(rolDelActor, "actor@innovatech.com.pe");
        var objetivo = Crear(RolUsuario.Colaborador);

        var error = Falla(() => objetivo.Deshabilitar(actor, false));

        Assert.Equal((CodigosRegla.Rn09, MensajesValidacion.SoloAdministradorDeshabilita), (error.Codigo, error.Message));
        Assert.True(objetivo.Habilitado);
    }

    [Fact]
    public void RN09_un_Administrador_deshabilitado_ya_no_puede_deshabilitar()
    {
        var inactivo = Crear(RolUsuario.Administrador, "inactivo@innovatech.com.pe", habilitado: false);

        Falla(() => Crear(RolUsuario.Colaborador).Deshabilitar(inactivo, false));
    }

    [Fact]
    public void Un_Administrador_no_se_deshabilita_a_si_mismo()
    {
        var administrador = Crear(RolUsuario.Administrador);

        var error = Falla(() => administrador.Deshabilitar(administrador, false));

        Assert.Equal(MensajesValidacion.NoPuedeDeshabilitarseASiMismo, error.Message);
    }

    [Fact]
    public void No_se_deshabilita_al_ultimo_Administrador_habilitado()
    {
        var actor = Crear(RolUsuario.Administrador, "actor@innovatech.com.pe");
        var ultimo = Crear(RolUsuario.Administrador, "ultimo@innovatech.com.pe");

        var error = Falla(() => ultimo.Deshabilitar(actor, esUltimoAdministradorHabilitado: true));

        Assert.Equal(MensajesValidacion.UltimoAdministradorActivo, error.Message);
        Assert.True(ultimo.Habilitado);
    }

    [Fact]
    public void Habilitar_tambien_exige_a_un_Administrador()
    {
        var deshabilitado = Crear(RolUsuario.Colaborador, habilitado: false);

        Falla(() => deshabilitado.Habilitar(Crear(RolUsuario.Colaborador, "otro@innovatech.com.pe")));
        deshabilitado.Habilitar(Crear(RolUsuario.Administrador, "admin@innovatech.com.pe"));

        Assert.True(deshabilitado.Habilitado);
    }

    [Fact]
    public void Un_movimiento_se_crea_completo_y_no_tiene_metodos_de_cambio()
    {
        var actor = Guid.NewGuid();
        var entidad = Guid.NewGuid();
        var ahora = new DateTimeOffset(2026, 11, 17, 9, 0, 0, TimeSpan.Zero);

        var movimiento = Movimiento.Registrar(ahora, actor, EntidadMovimiento.Equipo, entidad, "CambiarEstado", "Disponible", "Mantenimiento", "INV-0001");

        Assert.Equal((ahora, actor, EntidadMovimiento.Equipo, entidad, "CambiarEstado", "Disponible", "Mantenimiento", "INV-0001"),
            (movimiento.FechaHora, movimiento.ActorId, movimiento.Entidad, movimiento.EntidadId, movimiento.Accion,
             movimiento.EstadoAnterior, movimiento.EstadoNuevo, movimiento.Detalle));
        // Inmutable: ninguna propiedad pública se puede asignar y no hay métodos públicos de instancia propios.
        Assert.All(typeof(Movimiento).GetProperties(), propiedad => Assert.True(propiedad.SetMethod is null || !propiedad.SetMethod.IsPublic));
        Assert.Empty(typeof(Movimiento).GetMethods(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.DeclaredOnly)
            .Where(metodo => !metodo.IsSpecialName));
    }

    [Fact]
    public void Un_movimiento_sin_accion_se_rechaza()
    {
        Assert.Throws<ArgumentException>(() => Movimiento.Registrar(DateTimeOffset.UtcNow, Guid.NewGuid(), EntidadMovimiento.Usuario, Guid.NewGuid(), " "));
    }

    [Theory]
    [InlineData("inv-0042", "INV-0042", true)]
    [InlineData("  INV-0042  ", "INV-0042", true)]
    [InlineData("A.B_C/9-1", "A.B_C/9-1", true)]
    [InlineData("INV 0042", "INV 0042", false)]
    [InlineData("", "", false)]
    public void El_codigo_patrimonial_se_normaliza_y_se_valida_en_un_solo_lugar(string entrada, string normalizado, bool valido)
    {
        var resultado = CodigoPatrimonial.Normalizar(entrada);

        Assert.Equal(normalizado, resultado);
        Assert.Equal(valido, CodigoPatrimonial.EsValido(resultado));
    }

    [Fact]
    public void El_limite_del_codigo_patrimonial_es_50_caracteres()
    {
        Assert.True(CodigoPatrimonial.EsValido(new string('A', 50)));
        Assert.False(CodigoPatrimonial.EsValido(new string('A', 51)));
    }

    [Fact]
    public void Las_categorias_son_las_siete_del_caso()
    {
        Assert.Equal(7, CategoriasEquipo.Todas.Count);
        Assert.True(CategoriasEquipo.EsValida("Equipos de red"));
        Assert.False(CategoriasEquipo.EsValida("equipos de red"));
    }
}
