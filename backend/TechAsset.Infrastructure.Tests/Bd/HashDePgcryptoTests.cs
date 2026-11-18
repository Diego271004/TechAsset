using Npgsql;
using TechAsset.Infrastructure.Security;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>Compatibilidad entre el hash que genera pgcrypto en 05_datos_prueba.sql y BCrypt.Net, que usa la API.</summary>
public class HashDePgcryptoTests
{
    private const string CorreoDePrueba = "ana.torres@innovatech.com.pe";

    private static async Task<string> LeerHashAsync()
    {
        await using var conexion = new NpgsqlConnection(EntornoBd.AplicacionObligatoria);
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand("SELECT contrasena_hash FROM usuarios WHERE correo = @correo", conexion);
        comando.Parameters.AddWithValue("correo", CorreoDePrueba);
        return (string)(await comando.ExecuteScalarAsync())!;
    }

    [FactBd]
    public async Task BCrypt_valida_el_hash_2a_generado_por_pgcrypto_para_un_usuario_real()
    {
        var hash = await LeerHashAsync();
        var hasher = new BCryptPasswordHasher();

        Assert.StartsWith("$2a$", hash);
        Assert.True(hasher.Verificar(EntornoBd.ClavePrueba!, hash));
    }

    [FactBd]
    public async Task BCrypt_rechaza_una_clave_incorrecta_contra_el_hash_de_pgcrypto()
    {
        var hash = await LeerHashAsync();

        Assert.False(new BCryptPasswordHasher().Verificar(EntornoBd.ClavePrueba! + "x", hash));
    }
}
