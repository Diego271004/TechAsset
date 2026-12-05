# Ciclo de vida y planificación (apartado g)

## Modelo elegido: incremental e iterativo, con entregas por fase

Cada fase entrega un incremento que se construye, se prueba y se demuestra antes de pasar a la siguiente (build, pruebas, evidencia y confirmación). Dentro de cada fase se itera: se escribe la prueba o el criterio, se construye y se refina.

| Alternativa | Por qué se descarta |
|---|---|
| **Cascada** | Los requisitos del caso están definidos, pero tiene huecos que solo se ven al construir (S-04, S-05, S-06). Con cascada se descubrirían al final, cuando corregir cuesta más; además la rúbrica pide evidencias por criterio durante el curso, no solo al cierre |
| **Espiral** | Está pensado para proyectos grandes con riesgos técnicos altos y costosos de analizar. Aquí el equipo es una persona, el alcance es fijo y los riesgos son pocos y conocidos (tabla de riesgos); la sobrecarga de ciclos formales de análisis de riesgo no se justifica |
| **Scrum completo** | Requiere equipo, roles y cliente disponible. Se toma solo lo útil: incrementos cortos con criterio de cierre medible y revisión al final |
| **Prototipado desechable** | El producto final se construye sobre la base ya probada; solo la landing se prototipó (tres direcciones) y ese prototipo no pasó al código |

**Desviación consciente.** Antes del análisis formal se hicieron la Fase 0 (base reutilizada), la 0B (landing) y la 0C (sistema visual), porque la base ya existía y el diseño debía fijarse y verificarse antes de construir formularios. Riesgo: que el análisis contradiga lo ya hecho. Mitigación: la Fase 1 revisó el código existente y lo registra como «estado hoy» en [`02-trazabilidad.md`](02-trazabilidad.md); lo que no encaja (modelo de usuario con Id entero y nombre completo) se corrige en las Fases 2 y 3.

## Plan por fases

Fases ya cerradas: **0** base (backend 67 pruebas), **0B** landing, **0C** diseño (Vitest 515, axe 0 violaciones, jscpd 0,17 %). **1** es esta.

| Fase | Entregable | Criterio de cierre (medible) | Rúbrica |
|---|---|---|---|
| **2** Base de datos | Scripts 00 a 07: `usuarios`, `equipos`, `prestamos`, `movimientos` con todas las restricciones de [`03-modelo-de-datos.md`](03-modelo-de-datos.md), trigger de RN-02 y RN-03, rol `techasset_app` con permisos exactos, datos de prueba (3 roles, unos 12 equipos de varias categorías y áreas, préstamos en distintos estados) y pruebas de reglas que terminan en `ROLLBACK` | La base se recrea desde cero con `psql` sin errores; `06_verificacion.sql` pasa; `07_pruebas_restricciones.sql` demuestra RN-01 a RN-08 y RN-10 (cada violación falla con el error esperado); claves solo por variables de `psql` | 5 (base) |
| **3** Dominio y backend | Entidades con comportamiento, `IReglaPrestamo` (RN-01 a 04), servicios (usuarios, equipos, préstamos, reportes), validadores, repositorios, controladores, movimientos, Swagger, colección de Postman con los 7 escenarios | Una prueba unitaria por regla y por camino de error; prueba con base real de RN-01 concurrente (una `200`, una `409`) repetida 20 veces sin fallar; `ArquitecturaTests` verde; `login` real con la API corriendo | 2, 5 |
| **4** Entrada de datos | Formularios de usuario (registrar, modificar, deshabilitar), equipo (registrar, modificar, cambiar estado) y préstamo (solicitar, aprobar o rechazar, devolver con observaciones) | Una prueba por campo y por mensaje, mismos mensajes que el backend (prueba espejo); teclado y axe sin violaciones; **medición jscpd (antes de refinar)** | 2 |
| **5** Reutilización y refinamiento | Componentes compartidos para formularios, tablas con búsqueda y filtros, modales e indicadores; refactorización; limpieza de comentarios | **Medición jscpd (después)** menor que la de la Fase 4 y sin superar 0,3 %; prueba de arquitectura verde; comparación antes y después guardada | 3 |
| **6** Salida de datos | Listados de usuarios, equipos (búsqueda, filtros por estado y categoría, paginación) y préstamos (activos e historial); reportes por estado, más utilizados, por área y movimientos; dashboard con los 6 indicadores | Cada número comparado contra una consulta SQL directa en una prueba; estados vacío, carga y error en cada listado | 4 |
| **7** Integración y evaluación | Navegación completa entre módulos, persistencia comprobada, e2e de los 7 escenarios, capturas a 1280 y 375 px, accesibilidad, tabla escenario → evidencia, matriz regla → prueba con resultados | Los 7 guiones `escenarios/0N-*.mjs` pasan con login real; cero errores de consola; axe en 0. **La sustentación necesita un comando único que levante la base, la API y el frontend sobre UNA sola instancia de PostgreSQL** (hoy la API y las pruebas del backend usan la instancia de WSL en el puerto 55432 y los scripts de Windows usan la del puerto 5432); se prepara en esta fase y se ensaya completo antes de la Fase 8 | 5, 6 |
| **8** Cierre | README completo (requisitos, creación de la base por terminal, secretos, cómo ejecutar y probar), repositorio limpio, guía de sustentación con preguntas probables; informe técnico aparte | Clonar, crear la base y ejecutar siguiendo solo el README funciona; sin archivos vacíos ni secretos | 6 |

### Calendario por semanas del curso (S-21)

| Semanas | Fase | Nota |
|---|---|---|
| 1 a 2 | 0, 0B, 0C y 1 | Base, landing, diseño y análisis |
| 3 a 4 | 2 | Base de datos |
| 5 a 6 | 3 | Dominio y backend |
| 7 | 4 | Entrada de datos (Actividad 2) |
| 8 | 5 | Reutilización (Actividad 3) |
| 9 a 10 | 6 | Salida de datos (Actividad 4) |
| 11 | 7 | Integración (Actividad 5, **semana 11 según el caso**) |
| 12 | 8 | Evaluación funcional, informe y sustentación (Actividad 6) |

## Riesgos y mitigación

| Riesgo | Prob. | Impacto | Mitigación | Señal de alerta |
|---|---|---|---|---|
| **Entorno WSL**: Smart App Control bloquea los binarios .NET de Windows, así que el backend se compila y prueba en WSL (copia en `/home/diego/techasset`) | Alta | Alto (la demostración depende de ello) | Comandos exactos en el README; sincronización con `rsync`; .NET 8 propio en `~/.dotnet`; ensayar la demostración completa en ese entorno antes de la Fase 8; no cambiar ajustes de seguridad de Windows | Una prueba pasa en un entorno y falla en otro |
| **Concurrencia de préstamos (RN-01)**: dos aprobaciones del mismo equipo a la vez | Media | Alto | La barrera es el índice único parcial en la base; transacción por aprobación; prueba con dos tareas sincronizadas y base real, repetida 20 veces para detectar intermitencia | La prueba falla una de cada varias veces |
| **Alcance**: 17 RF, 10 RN, 7 escenarios, accesibilidad y medición | Alta | Alto | Orden por valor y por criterio de rúbrica; lo no pedido queda fuera y declarado (cancelar o editar préstamos, notificaciones, exportar); cada fase cierra con evidencia, no con funciones a medias | Una fase excede su semana |
| **Ambigüedad del caso** (RN-05, RN-04, quién aprueba) | Alta | Alto | S-05, S-06 y S-10 quedaron decididos por el estudiante en la Fase 2 y se confirman con el docente; mientras tanto el diseño aísla el cambio (una columna y una regla) | Respuesta distinta del docente |
| **Divergencia entre scripts SQL y el mapeo de EF Core** (no hay migraciones) | Media | Medio | Prueba de contrato con la base real que recorre cada tabla; los scripts son la única fuente del esquema | Un mapeo falla en la base real |
| **Mensajes de validación distintos entre frontend y backend** | Media | Medio | Prueba espejo que compara ambas listas (ya existe) | La prueba espejo falla |
| **Secretos expuestos** (claves, cadena de conexión) | Baja | Alto | `user-secrets` y variables; `psql` con variables; revisión de commits; `.gitignore` para `.env*` | Una clave aparece en un diff |
| **Repositorio dentro de OneDrive**: sincroniza miles de archivos (`node_modules`, `bin`, `obj`) y puede bloquear o duplicar archivos de `.git` | Media | Medio | Excluir esas carpetas de la sincronización o mover el repositorio fuera de OneDrive; confirmar con el estudiante; respaldo con el remoto de GitHub cuando lo entregue | Archivos «en conflicto» o commits lentos |
| **Pérdida de trabajo** (sin remoto hoy) | Media | Alto | Commits por fase; el remoto vacío «TechAsset» lo crea el estudiante; respaldo en GitHub | Sin remoto al cerrar la Fase 3 |
| **Evidencias incompletas para la rúbrica** | Media | Alto | Cada fase guarda capturas y mediciones en `docs/evidencias`; la matriz regla → prueba se completa fase a fase | Una prueba prevista no existe al cerrar su fase |
| **Informe y sustentación sin formato definido** (S-22) | Media | Medio | Preguntar extensión, formato y fecha al iniciar la Fase 7; armar el informe a partir de este análisis y las evidencias | Sin respuesta al llegar la Fase 7 |

## Seguimiento

Cada cierre de fase entrega: resumen corto con evidencia, tabla «regla del caso → cómo se cumplió» (con archivo o prueba por fila; lo pendiente se marca pendiente) y espera de confirmación antes de la siguiente.

## Ejecución real

Cada fase se desarrolló en su propia rama (`feature/bd`, `feature/dominio-backend`, `feature/entrada-datos`, `feature/refinamiento`, `feature/salida-datos`, `feature/integracion`, `feature/entrega` y siguientes) y se integró en `main` al cerrar. El historial de Git (`git log --graph --all`) es el registro verificable del avance.
