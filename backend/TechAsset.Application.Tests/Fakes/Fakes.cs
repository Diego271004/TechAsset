using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Tests.Fakes;

/// <summary>Repositorio en memoria: busca por coincidencia exacta, como el índice único de la base.</summary>
public sealed class FakeUsuarioRepository : IUsuarioRepository
{
    public List<Usuario> Usuarios { get; } = new();

    public Usuario Agregar(string correo, RolUsuario rol = RolUsuario.Colaborador, bool activo = true, string hash = "fake-hash:Clave#123")
    {
        var usuario = new Usuario
        {
            Id = Usuarios.Count + 1,
            NombreCompleto = "Persona " + (Usuarios.Count + 1),
            Correo = correo,
            Rol = rol,
            Activo = activo,
            ContrasenaHash = hash,
        };
        Usuarios.Add(usuario);
        return usuario;
    }

    public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken cancellationToken) =>
        Task.FromResult(Usuarios.FirstOrDefault(usuario => usuario.Correo == correo));

    public Task<Usuario?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(Usuarios.FirstOrDefault(usuario => usuario.Id == id));

    public Task<IReadOnlyList<Usuario>> ListarAsync(RolUsuario? rol, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<Usuario>>(Usuarios.Where(usuario => rol is null || usuario.Rol == rol).ToList());

    public Task AgregarAsync(Usuario usuario, CancellationToken cancellationToken)
    {
        usuario.Id = Usuarios.Count + 1;
        Usuarios.Add(usuario);
        return Task.CompletedTask;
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

    public (string token, DateTime expiraEn) Generar(Usuario usuario)
    {
        Llamadas++;
        return ($"token-de-{usuario.Correo}", Expiracion);
    }
}
