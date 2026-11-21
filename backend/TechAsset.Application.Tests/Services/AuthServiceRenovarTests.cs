using Microsoft.Extensions.Options;
using TechAsset.Application.Common;
using TechAsset.Application.Services;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Application.Validators;

namespace TechAsset.Application.Tests.Services;

/// <summary>Renovación de sesión: la duración máxima absoluta y el inicio real que se conserva. Con repositorio y reloj falsos.</summary>
public class AuthServiceRenovarTests
{
    private const string Correo = "ana.torres@innovatech.com.pe";

    private readonly FakeUsuarioRepository _usuarios = new();
    private readonly FakeTokenGenerator _tokens = new() { DuracionMaximaDeSesion = TimeSpan.FromMinutes(720) };
    private readonly RelojFijoDeSesion _reloj = new();
    private readonly AuthService _servicio;

    public AuthServiceRenovarTests()
    {
        _servicio = new AuthService(
            new LoginRequestValidator(Options.Create(new OpcionesAutenticacion())),
            _usuarios, new FakePasswordHasher(), _tokens, _reloj);
    }

    private DateTime HaceMinutos(int minutos) => _reloj.Ahora.UtcDateTime.AddMinutes(-minutos);

    [Fact]
    public async Task Dentro_del_limite_renueva_y_conserva_el_inicio_real_de_la_sesion()
    {
        var ana = _usuarios.Sembrar(Correo);
        var inicio = HaceMinutos(200);

        var resultado = await _servicio.RenovarSesionAsync(ana.Id, inicio, CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.Exitoso, resultado.Estado);
        Assert.Equal(inicio, _tokens.InicioRecibido); // no se reinicia la cuenta de las 12 horas
        Assert.Equal($"token-renovado-de-{Correo}", resultado.Respuesta!.Token);
        Assert.Equal(ana.Id, resultado.Respuesta.UsuarioId);
        Assert.Equal(ana.NombreCompleto, resultado.Respuesta.NombreCompleto);
        Assert.Equal(ana.Rol.ToString(), resultado.Respuesta.Rol);
        Assert.Equal(FakeTokenGenerator.Expiracion, resultado.Respuesta.ExpiraEn);
    }

    [Fact]
    public async Task Pasado_el_limite_absoluto_no_renueva_y_dice_que_la_sesion_llego_a_su_duracion_maxima()
    {
        var ana = _usuarios.Sembrar(Correo);

        var resultado = await _servicio.RenovarSesionAsync(ana.Id, HaceMinutos(721), CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.SesionMaxima, resultado.Estado);
        Assert.Equal(MensajesValidacion.SesionMaxima, resultado.Mensaje);
        Assert.Null(resultado.Respuesta);
        Assert.Equal(0, _tokens.Llamadas); // ni siquiera se emite un token
    }

    [Fact]
    public async Task En_el_instante_exacto_del_limite_ya_no_renueva()
    {
        var ana = _usuarios.Sembrar(Correo);

        var resultado = await _servicio.RenovarSesionAsync(ana.Id, HaceMinutos(720), CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.SesionMaxima, resultado.Estado);
    }

    [Fact]
    public async Task Un_segundo_antes_del_limite_todavia_renueva()
    {
        var ana = _usuarios.Sembrar(Correo);
        var inicio = _reloj.Ahora.UtcDateTime - TimeSpan.FromMinutes(720) + TimeSpan.FromSeconds(1);

        var resultado = await _servicio.RenovarSesionAsync(ana.Id, inicio, CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task Un_token_sin_inicio_de_sesion_no_se_renueva_y_pide_iniciar_sesion_de_nuevo()
    {
        var ana = _usuarios.Sembrar(Correo);

        var resultado = await _servicio.RenovarSesionAsync(ana.Id, null, CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.SesionInvalida, resultado.Estado);
        Assert.Equal(MensajesValidacion.SesionTerminada, resultado.Mensaje);
        Assert.Equal(0, _tokens.Llamadas);
    }

    [Fact]
    public async Task Si_la_persona_ya_no_existe_no_renueva()
    {
        var resultado = await _servicio.RenovarSesionAsync(Guid.NewGuid(), HaceMinutos(10), CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.SesionInvalida, resultado.Estado);
        Assert.Equal(0, _tokens.Llamadas);
    }

    [Fact]
    public async Task El_limite_sale_de_la_configuracion_del_generador_y_no_de_un_numero_fijo()
    {
        var ana = _usuarios.Sembrar(Correo);
        var servicio = new AuthService(
            new LoginRequestValidator(Options.Create(new OpcionesAutenticacion())), _usuarios, new FakePasswordHasher(),
            new FakeTokenGenerator { DuracionMaximaDeSesion = TimeSpan.FromMinutes(30) }, _reloj);

        var resultado = await servicio.RenovarSesionAsync(ana.Id, HaceMinutos(31), CancellationToken.None);

        Assert.Equal(EstadoAutenticacion.SesionMaxima, resultado.Estado);
    }
}
