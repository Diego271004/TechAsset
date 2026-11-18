using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TechAsset.Domain.Entities;

namespace TechAsset.Infrastructure.Persistence.Configurations;

// Mapeo EXPLÍCITO del esquema de database/03_crear_tablas.sql (sin migraciones, sin EnsureCreated): cada tabla, columna,
// longitud y clave foránea se declara aquí. Los Id los genera el Domain (Guid.NewGuid): el default de la base queda para los scripts.

public sealed class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> builder)
    {
        builder.ToTable("usuarios");
        builder.HasKey(usuario => usuario.Id);
        builder.Property(usuario => usuario.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(usuario => usuario.Nombres).HasColumnName("nombres").HasMaxLength(100).IsRequired();
        builder.Property(usuario => usuario.Apellidos).HasColumnName("apellidos").HasMaxLength(100).IsRequired();
        builder.Property(usuario => usuario.Correo).HasColumnName("correo").HasMaxLength(150).IsRequired();
        builder.Property(usuario => usuario.Area).HasColumnName("area").HasMaxLength(100).IsRequired();
        builder.Property(usuario => usuario.Habilitado).HasColumnName("estado");
        builder.Property(usuario => usuario.Rol).HasColumnName("rol").HasMaxLength(30).HasConversion<string>();
        builder.Property(usuario => usuario.ContrasenaHash).HasColumnName("contrasena_hash").HasMaxLength(100).IsRequired();
        builder.Ignore(usuario => usuario.NombreCompleto);
    }
}

public sealed class EquipoConfiguration : IEntityTypeConfiguration<Equipo>
{
    public void Configure(EntityTypeBuilder<Equipo> builder)
    {
        builder.ToTable("equipos");
        builder.HasKey(equipo => equipo.Id);
        builder.Property(equipo => equipo.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(equipo => equipo.CodigoPatrimonial).HasColumnName("codigo_patrimonial").HasMaxLength(50).IsRequired();
        builder.Property(equipo => equipo.Nombre).HasColumnName("nombre").HasMaxLength(100).IsRequired();
        builder.Property(equipo => equipo.Categoria).HasColumnName("categoria").HasMaxLength(50).IsRequired();
        builder.Property(equipo => equipo.Marca).HasColumnName("marca").HasMaxLength(50).IsRequired();
        builder.Property(equipo => equipo.Estado).HasColumnName("estado").HasMaxLength(30).HasConversion<string>();
        // D-05: token de concurrencia optimista con la columna de sistema xmin de PostgreSQL.
        builder.Property<uint>("xmin").HasColumnName("xmin").HasColumnType("xid").ValueGeneratedOnAddOrUpdate().IsConcurrencyToken();
    }
}

public sealed class PrestamoConfiguration : IEntityTypeConfiguration<Prestamo>
{
    public void Configure(EntityTypeBuilder<Prestamo> builder)
    {
        builder.ToTable("prestamos");
        builder.HasKey(prestamo => prestamo.Id);
        builder.Property(prestamo => prestamo.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(prestamo => prestamo.UsuarioId).HasColumnName("usuario_id");
        builder.Property(prestamo => prestamo.EquipoId).HasColumnName("equipo_id");
        builder.Property(prestamo => prestamo.FechaPrestamo).HasColumnName("fecha_prestamo").HasColumnType("date");
        builder.Property(prestamo => prestamo.FechaDevolucion).HasColumnName("fecha_devolucion").HasColumnType("date");
        builder.Property(prestamo => prestamo.Observacion).HasColumnName("observacion").HasColumnType("text");
        builder.Property(prestamo => prestamo.Estado).HasColumnName("estado").HasMaxLength(20).HasConversion<string>();
        builder.Property(prestamo => prestamo.FechaDevolucionReal).HasColumnName("fecha_devolucion_real").HasColumnType("date");
        builder.Property(prestamo => prestamo.AprobadoPorId).HasColumnName("aprobado_por");
        builder.Property(prestamo => prestamo.CreadoEn).HasColumnName("creado_en").HasColumnType("timestamp with time zone");
        builder.Property<uint>("xmin").HasColumnName("xmin").HasColumnType("xid").ValueGeneratedOnAddOrUpdate().IsConcurrencyToken();

        // RN-05 y RN-06: claves foráneas con RESTRICT, igual que en la base.
        builder.HasOne<Usuario>().WithMany().HasForeignKey(prestamo => prestamo.UsuarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Equipo>().WithMany().HasForeignKey(prestamo => prestamo.EquipoId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Usuario>().WithMany().HasForeignKey(prestamo => prestamo.AprobadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class MovimientoConfiguration : IEntityTypeConfiguration<Movimiento>
{
    public void Configure(EntityTypeBuilder<Movimiento> builder)
    {
        builder.ToTable("movimientos");
        builder.HasKey(movimiento => movimiento.Id);
        builder.Property(movimiento => movimiento.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(movimiento => movimiento.FechaHora).HasColumnName("fecha_hora").HasColumnType("timestamp with time zone");
        builder.Property(movimiento => movimiento.ActorId).HasColumnName("actor_id");
        builder.Property(movimiento => movimiento.Entidad).HasColumnName("entidad").HasMaxLength(20).HasConversion<string>();
        builder.Property(movimiento => movimiento.EntidadId).HasColumnName("entidad_id");
        builder.Property(movimiento => movimiento.Accion).HasColumnName("accion").HasMaxLength(40).IsRequired();
        builder.Property(movimiento => movimiento.EstadoAnterior).HasColumnName("estado_anterior").HasMaxLength(30);
        builder.Property(movimiento => movimiento.EstadoNuevo).HasColumnName("estado_nuevo").HasMaxLength(30);
        builder.Property(movimiento => movimiento.Detalle).HasColumnName("detalle").HasColumnType("text");

        builder.HasOne<Usuario>().WithMany().HasForeignKey(movimiento => movimiento.ActorId).OnDelete(DeleteBehavior.Restrict);
    }
}
