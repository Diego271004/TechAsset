using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Application.Reglas;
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
        servicios.AddScoped<IValidator<ActualizarUsuarioDto>, ActualizarUsuarioValidator>();
        servicios.AddScoped<IValidator<CambiarEstadoUsuarioDto>, CambiarEstadoUsuarioValidator>();
        servicios.AddScoped<IValidator<CrearEquipoDto>, CrearEquipoValidator>();
        servicios.AddScoped<IValidator<ActualizarEquipoDto>, ActualizarEquipoValidator>();
        servicios.AddScoped<IValidator<CambiarEstadoEquipoDto>, CambiarEstadoEquipoValidator>();
        servicios.AddScoped<IValidator<SolicitarPrestamoDto>, SolicitarPrestamoValidator>();
        servicios.AddScoped<IValidator<RegistrarPrestamoDirectoDto>, RegistrarPrestamoDirectoValidator>();
        servicios.AddScoped<IValidator<RechazarPrestamoDto>, RechazarPrestamoValidator>();
        servicios.AddScoped<IValidator<DevolverPrestamoDto>, DevolverPrestamoValidator>();

        // Estrategias: agregar una regla de préstamo es registrar otra clase aquí.
        servicios.AddSingleton<IReglaPrestamo, ReglaEquipoSinPrestamoActivo>();
        servicios.AddSingleton<IReglaPrestamo, ReglaEquipoNoEnMantenimiento>();
        servicios.AddSingleton<IReglaPrestamo, ReglaEquipoNoDadoDeBaja>();
        servicios.AddSingleton<IReglaPrestamo, ReglaFechaDevolucionPosterior>();

        servicios.AddScoped<RegistradorDeMovimientos>();
        servicios.AddScoped<IAuthService, AuthService>();
        servicios.AddScoped<IUsuarioService, UsuarioService>();
        servicios.AddScoped<IEquipoService, EquipoService>();
        servicios.AddScoped<IPrestamoService, PrestamoService>();
        servicios.AddScoped<IConsultaService, ConsultaService>();
        return servicios;
    }
}
