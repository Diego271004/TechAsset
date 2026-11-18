using System.IdentityModel.Tokens.Jwt;
using Microsoft.Extensions.Options;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Security;

namespace TechAsset.Infrastructure.Tests.Security;

public class JwtTokenGeneratorTests
{
    private sealed class RelojFijo : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new(2026, 11, 3, 12, 0, 0, 123, TimeSpan.Zero);
    }

    private static JwtTokenGenerator CrearGenerador() => new(
        Options.Create(new JwtOptions
        {
            Issuer = "TechAsset.API",
            Audience = "TechAsset.Frontend",
            Key = new string('k', 64),
            MinutosExpiracion = 30,
        }),
        new RelojFijo());

    private static readonly Usuario Carla =
        Usuario.Crear("Carla", "Rojas", "carla.rojas@innovatech.com.pe", "Gerencia", RolUsuario.Administrador, "$2a$11$hash-de-prueba");

    [Fact]
    public void El_token_lleva_id_correo_nombre_y_rol()
    {
        var (token, _) = CrearGenerador().Generar(Carla);

        var leido = new JwtSecurityTokenHandler().ReadJwtToken(token);
        Assert.Equal(Carla.Id.ToString(), leido.Subject);
        Assert.Equal("carla.rojas@innovatech.com.pe", leido.Claims.First(c => c.Type == JwtRegisteredClaimNames.Email).Value);
        Assert.Equal("Carla Rojas", leido.Claims.First(c => c.Type == JwtRegisteredClaimNames.Name).Value);
        Assert.Equal("Administrador", leido.Claims.First(c => c.Type == JwtTokenGenerator.ClaimRol).Value);
        Assert.Equal("TechAsset.API", leido.Issuer);
    }

    [Fact]
    public void La_expiracion_coincide_con_la_del_token_y_dura_los_minutos_configurados()
    {
        var (token, expiraEn) = CrearGenerador().Generar(Carla);

        var leido = new JwtSecurityTokenHandler().ReadJwtToken(token);
        Assert.Equal(expiraEn, leido.ValidTo);
        Assert.Equal(new DateTime(2026, 11, 3, 12, 30, 0, DateTimeKind.Utc), expiraEn);
    }

    [Fact]
    public void El_token_no_contiene_la_contrasena_ni_su_hash()
    {
        var usuario = Usuario.Crear("Ana", "Torres", "ana@innovatech.com.pe", "Finanzas", RolUsuario.Colaborador, "$2a$11$secreto");

        var (token, _) = CrearGenerador().Generar(usuario);

        Assert.DoesNotContain("secreto", new JwtSecurityTokenHandler().ReadJwtToken(token).Payload.SerializeToJson());
    }
}
