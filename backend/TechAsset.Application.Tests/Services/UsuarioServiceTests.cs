using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Tests.Services;

public class UsuarioServiceTests
{
    private readonly Mundo _mundo = new();

    private static CrearUsuarioDto Valido() =>
        new("Luis", "Quispe", "luis.quispe@innovatech.com.pe", "Ventas", "Colaborador", true, "Clave#123");

    private Task<ResultadoOperacion<UsuarioDto>> Crear(CrearUsuarioDto dto, Actor? actor = null) =>
        _mundo.CrearUsuarioService().CrearAsync(dto, actor ?? _mundo.ActorAdministrador, CancellationToken.None);

    private Task<ResultadoOperacion<UsuarioDto>> CambiarEstado(Guid id, bool? habilitado, Actor? actor = null) =>
        _mundo.CrearUsuarioService().CambiarEstadoAsync(id, new CambiarEstadoUsuarioDto(habilitado), actor ?? _mundo.ActorAdministrador, CancellationToken.None);

    private int Usuarios => _mundo.Usuarios.Usuarios.Count;

    [Theory]
    [InlineData("12345")]
    [InlineData("!!!")]
    [InlineData("Ana2")]
    [InlineData("-Ana")]
    public async Task Nombres_y_apellidos_sin_formato_de_nombre_se_rechazan(string texto)
    {
        var resultado = await Crear(Valido() with { Nombres = texto, Apellidos = texto });

        Assert.Equal(MensajesValidacion.NombresFormatoInvalido, resultado.Errores[CamposFormulario.Nombres][0]);
        Assert.Equal(MensajesValidacion.ApellidosFormatoInvalido, resultado.Errores[CamposFormulario.Apellidos][0]);
        Assert.Equal(EstadoOperacion.DatosInvalidos, resultado.Estado);
    }

    [Theory]
    [InlineData("María José", "De la Cruz")]
    [InlineData("Ñusta", "O'Higgins")]
    [InlineData("José-Luis", "Pérez Ávila")]
    public async Task Nombres_reales_con_tildes_enie_apostrofo_y_guion_se_aceptan(string nombres, string apellidos)
    {
        var resultado = await Crear(Valido() with { Nombres = nombres, Apellidos = apellidos });

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Theory]
    [InlineData("12345")]
    [InlineData("!!!")]
    public async Task El_area_sin_letras_se_rechaza(string area)
    {
        var resultado = await Crear(Valido() with { Area = area });

        Assert.Equal(MensajesValidacion.AreaFormatoInvalido, resultado.Errores[CamposFormulario.Area][0]);
    }

    [Fact]
    public async Task Todos_los_campos_vacios_devuelven_un_error_por_campo()
    {
        var resultado = await Crear(new CrearUsuarioDto("", "", "", "", "", null, ""));

        Assert.Equal(EstadoOperacion.DatosInvalidos, resultado.Estado);
        Assert.Equal(MensajesValidacion.NombresVacios, resultado.Errores[CamposFormulario.Nombres][0]);
        Assert.Equal(MensajesValidacion.ApellidosVacios, resultado.Errores[CamposFormulario.Apellidos][0]);
        Assert.Equal(MensajesValidacion.AreaVacia, resultado.Errores[CamposFormulario.Area][0]);
        Assert.Equal(MensajesValidacion.CorreoUsuarioVacio, resultado.Errores[CamposFormulario.Correo][0]);
        Assert.Equal(MensajesValidacion.RolVacio, resultado.Errores[CamposFormulario.Rol][0]);
        Assert.Equal(MensajesValidacion.ContrasenaInicialVacia, resultado.Errores[CamposFormulario.Contrasena][0]);
    }

    [Theory]
    [InlineData("luis.quispe", MensajesValidacion.CorreoFormatoInvalido)]
    [InlineData("luis@gmail.com", "Usa tu correo institucional (termina en @innovatech.com.pe).")]
    public async Task Correo_invalido_da_su_mensaje(string correo, string mensaje)
    {
        var resultado = await Crear(Valido() with { Correo = correo });

        Assert.Equal(mensaje, resultado.Errores[CamposFormulario.Correo][0]);
    }

    [Fact]
    public async Task Rol_fuera_de_la_lista_se_rechaza()
    {
        var resultado = await Crear(Valido() with { Rol = "Superusuario" });

        Assert.Equal(MensajesValidacion.RolInvalido, resultado.Errores[CamposFormulario.Rol][0]);
    }

    [Fact]
    public async Task Nombres_de_mas_de_100_caracteres_se_rechazan()
    {
        var resultado = await Crear(Valido() with { Nombres = new string('a', 101) });

        Assert.Equal(MensajesValidacion.NombresDemasiadoLargos, resultado.Errores[CamposFormulario.Nombres][0]);
    }

    [Fact]
    public async Task Contrasena_de_mas_de_72_caracteres_se_rechaza()
    {
        var resultado = await Crear(Valido() with { Contrasena = new string('a', 73) });

        Assert.Equal(MensajesValidacion.ContrasenaInicialDemasiadoLarga, resultado.Errores[CamposFormulario.Contrasena][0]);
    }

    [Theory]
    [InlineData("Ab1")] // menos de 8 caracteres
    [InlineData("Abcde1f")] // 7 caracteres
    [InlineData("12345678")] // sin letras
    [InlineData("abcdefgh")] // sin números
    [InlineData("!!!!!!!!")] // ni letras ni números
    public async Task U2_la_contrasena_inicial_exige_8_caracteres_con_al_menos_una_letra_y_un_numero(string contrasena)
    {
        var antes = Usuarios;

        var resultado = await Crear(Valido() with { Contrasena = contrasena });

        Assert.Equal(EstadoOperacion.DatosInvalidos, resultado.Estado);
        Assert.Equal(MensajesValidacion.ContrasenaInicialRequisitos, resultado.Errores[CamposFormulario.Contrasena][0]);
        Assert.Equal(antes, Usuarios);
    }

    [Theory]
    [InlineData("Abcdefg1")] // justo 8
    [InlineData("12345678a")]
    [InlineData("clave segura 2026")] // los espacios están permitidos
    public async Task U2_una_contrasena_inicial_que_cumple_se_acepta(string contrasena)
    {
        var resultado = await Crear(Valido() with { Contrasena = contrasena });

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task U2_el_limite_superior_es_72_caracteres()
    {
        var justo = await Crear(Valido() with { Contrasena = new string('a', 71) + "1" });
        var pasado = await Crear(Valido() with { Correo = "otro@innovatech.com.pe", Contrasena = new string('a', 72) + "1" });

        Assert.Equal(EstadoOperacion.Exitoso, justo.Estado);
        Assert.Equal(MensajesValidacion.ContrasenaInicialDemasiadoLarga, pasado.Errores[CamposFormulario.Contrasena][0]);
    }

    [Fact]
    public async Task RN08_correo_ya_registrado_se_rechaza_con_409_aunque_cambien_mayusculas_y_espacios()
    {
        _mundo.Usuarios.Sembrar("luis.quispe@innovatech.com.pe");
        var antes = Usuarios;

        var resultado = await Crear(Valido() with { Correo = "  Luis.Quispe@innovatech.com.pe " });

        Assert.Equal(EstadoOperacion.Conflicto, resultado.Estado);
        Assert.Equal(MensajesValidacion.CorreoYaRegistrado, resultado.Mensaje);
        Assert.Equal(CodigosRegla.Rn08, resultado.Codigo);
        Assert.Equal(CamposFormulario.Correo, resultado.Campo);
        Assert.Equal(antes, Usuarios);
    }

    [Fact]
    public async Task RN08_si_la_base_detecta_el_duplicado_primero_tambien_es_409()
    {
        _mundo.Unidad.FalloAlGuardar = new ReglaDeNegocioException(CodigosRegla.Rn08, MensajesValidacion.CorreoYaRegistrado);

        var resultado = await Crear(Valido());

        Assert.Equal(EstadoOperacion.Conflicto, resultado.Estado);
        Assert.Equal(CodigosRegla.Rn08, resultado.Codigo);
    }

    [Fact]
    public async Task Usuario_valido_se_guarda_con_correo_normalizado_hash_y_movimiento()
    {
        var resultado = await Crear(Valido() with { Nombres = "  Luis ", Correo = " Luis.Quispe@innovatech.com.pe " });

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        var guardado = _mundo.Usuarios.Usuarios.Single(usuario => usuario.Correo == "luis.quispe@innovatech.com.pe");
        Assert.Equal("Luis", guardado.Nombres);
        Assert.Equal(RolUsuario.Colaborador, guardado.Rol);
        Assert.Equal("fake-hash:Clave#123", guardado.ContrasenaHash);
        Assert.Equal("Colaborador", resultado.Valor!.Rol);
        var movimiento = Assert.Single(_mundo.Movimientos.Movimientos);
        Assert.Equal((EntidadMovimiento.Usuario, "Crear", _mundo.Administrador.Id), (movimiento.Entidad, movimiento.Accion, movimiento.ActorId));
        Assert.Equal(1, _mundo.Unidad.Guardados);
    }

    [Fact]
    public async Task Sin_indicar_Habilitado_el_usuario_queda_habilitado()
    {
        await Crear(Valido() with { Habilitado = null });

        Assert.True(_mundo.Usuarios.Usuarios.Single(u => u.Correo == "luis.quispe@innovatech.com.pe").Habilitado);
    }

    [Theory]
    [InlineData(RolUsuario.ResponsableTecnologia)]
    [InlineData(RolUsuario.Colaborador)]
    public async Task RN09_solo_el_Administrador_crea_usuarios(RolUsuario rol)
    {
        var resultado = await Crear(Valido(), new Actor(Guid.NewGuid(), rol));

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
        Assert.Empty(_mundo.Movimientos.Movimientos);
    }

    [Fact]
    public async Task RN09_el_Administrador_deshabilita_a_otro_usuario_y_queda_un_movimiento()
    {
        var resultado = await CambiarEstado(_mundo.Colaborador.Id, false);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.False(_mundo.Colaborador.Habilitado);
        var movimiento = Assert.Single(_mundo.Movimientos.Movimientos);
        Assert.Equal(("Deshabilitar", "Habilitado", "Deshabilitado"), (movimiento.Accion, movimiento.EstadoAnterior, movimiento.EstadoNuevo));
    }

    [Theory]
    [InlineData(RolUsuario.ResponsableTecnologia)]
    [InlineData(RolUsuario.Colaborador)]
    public async Task RN09_el_Responsable_y_el_Colaborador_no_deshabilitan_usuarios(RolUsuario rol)
    {
        var resultado = await CambiarEstado(_mundo.Colaborador.Id, false, Mundo.ComoActor(rol == RolUsuario.Colaborador ? _mundo.Colaborador : _mundo.Responsable));

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
        Assert.True(_mundo.Colaborador.Habilitado);
    }

    [Fact]
    public async Task Un_Administrador_no_se_deshabilita_a_si_mismo()
    {
        _mundo.Usuarios.Sembrar("jorge.paredes@innovatech.com.pe", RolUsuario.Administrador);

        var resultado = await CambiarEstado(_mundo.Administrador.Id, false);

        Assert.Equal(EstadoOperacion.Conflicto, resultado.Estado);
        Assert.Equal(MensajesValidacion.NoPuedeDeshabilitarseASiMismo, resultado.Mensaje);
        Assert.True(_mundo.Administrador.Habilitado);
    }

    [Fact]
    public async Task Con_dos_Administradores_activos_uno_puede_deshabilitar_al_otro()
    {
        var segundo = _mundo.Usuarios.Sembrar("jorge.paredes@innovatech.com.pe", RolUsuario.Administrador);

        var resultado = await CambiarEstado(segundo.Id, false);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.False(segundo.Habilitado);
    }

    [Fact]
    public async Task El_ultimo_Administrador_activo_no_cambia_de_rol()
    {
        var resultado = await _mundo.CrearUsuarioService().ActualizarAsync(
            _mundo.Administrador.Id, new ActualizarUsuarioDto("Carla", "Rojas", "Gerencia", "Colaborador"),
            _mundo.ActorAdministrador, CancellationToken.None);

        Assert.Equal(EstadoOperacion.Conflicto, resultado.Estado);
        Assert.Equal(MensajesValidacion.UltimoAdministradorActivo, resultado.Mensaje);
        Assert.Equal(RolUsuario.Administrador, _mundo.Administrador.Rol);
    }

    [Fact]
    public async Task Habilitar_de_nuevo_a_un_usuario_deshabilitado_registra_el_movimiento()
    {
        await CambiarEstado(_mundo.Colaborador.Id, false);
        var resultado = await CambiarEstado(_mundo.Colaborador.Id, true);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.True(_mundo.Colaborador.Habilitado);
        Assert.Equal(["Deshabilitar", "Habilitar"], _mundo.Movimientos.Movimientos.Select(m => m.Accion).ToArray());
    }

    [Fact]
    public async Task Cambiar_el_estado_sin_indicarlo_devuelve_error_en_el_campo()
    {
        var resultado = await CambiarEstado(_mundo.Colaborador.Id, null);

        Assert.Equal(MensajesValidacion.EstadoUsuarioVacio, resultado.Errores[CamposFormulario.Habilitado][0]);
    }

    [Fact]
    public async Task Cambiar_el_estado_de_un_usuario_inexistente_es_404()
    {
        var resultado = await CambiarEstado(Guid.NewGuid(), false);

        Assert.Equal(EstadoOperacion.NoEncontrado, resultado.Estado);
    }

    [Fact]
    public async Task Actualizar_cambia_los_datos_pero_no_el_correo()
    {
        var resultado = await _mundo.CrearUsuarioService().ActualizarAsync(
            _mundo.Colaborador.Id, new ActualizarUsuarioDto(" Ana María ", "Torres", "Finanzas", "ResponsableTecnologia"),
            _mundo.ActorAdministrador, CancellationToken.None);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal("Ana María", _mundo.Colaborador.Nombres);
        Assert.Equal("ana.torres@innovatech.com.pe", _mundo.Colaborador.Correo);
        Assert.Equal(RolUsuario.ResponsableTecnologia, _mundo.Colaborador.Rol);
    }
}
