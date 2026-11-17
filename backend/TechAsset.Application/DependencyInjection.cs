using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Application.Services;
using TechAsset.Application.Validators;

namespace TechAsset.Application;

public static class DependencyInjection
{
    public static IServiceCollection AgregarAplicacion(this IServiceCollection servicios)
    {
        servicios.AddOptions<Common.OpcionesAutenticacion>();
        servicios.TryAddSingleton(TimeProvider.System);
        servicios.AddScoped<IValidator<LoginRequestDto>, LoginRequestValidator>();
        servicios.AddScoped<IValidator<CrearUsuarioDto>, CrearUsuarioValidator>();
        servicios.AddScoped<IAuthService, AuthService>();
        servicios.AddScoped<IUsuarioService, UsuarioService>();
        return servicios;
    }
}
