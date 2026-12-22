# 8. Datos: de la maqueta a la base real

Hoy todo vive en el navegador (`localStorage`, clave `pelukan:v2`), pero las pantallas no lo saben: solo usan
`lib/store.ts`. Para pasar a una base real se cambia ese archivo. Las reglas (`lib/actions.ts` y
`lib/availability.ts`) son funciones puras y sirven igual en el servidor.

## Tablas

| Tabla | Tipo en el código | Una fila por | Contenido |
|---|---|---|---|
| `reservas` | `Booking` | reserva | fecha, hora, duración, estado, servicio, datos del cliente y del perro, creación |
| `fechas` | `DayOverride` | fecha que se aparta del horario habitual | cerrada, horas propias, horas bloqueadas |
| `configuracion` | `Settings` | una sola | duración del turno, días de atención, horas por día de la semana |

- El estado de cada hora (libre, reservada, bloqueada, cruzada, pasada) **no se guarda**: lo calcula `daySlots`.
- La duración se copia en cada reserva: cambiar la de los turnos no altera lo ya agendado.
- Fecha y hora van en columnas separadas (`date` y `time`), como las dice la persona y no como instante UTC. Así ni el
  cambio de hora ni la ubicación del servidor las corren.
- Cada regla devuelve la única fila que cambia (`Change`), o el motivo para mostrar.

## Operaciones (`lib/store.ts`)

| Quién | Operación | Qué escribe |
|---|---|---|
| Sitio público | `requestBooking` | una reserva nueva, «pendiente» |
| Panel | `addBooking` | una reserva nueva, «confirmada» |
| Panel | `setStatus`, `reschedule` | esa reserva |
| Panel | `saveTime`, `removeTime`, `setTimeBlocked`, `setDayClosed`, `resetDay` | esa fecha (`resetDay` la borra) |
| Panel | `setWorkDay`, `setDuration`, `setWeeklyTimes`, `addWeeklyTime`, `removeWeeklyTime` | la configuración |
| Solo maqueta | `resetDemo` | desaparece |

Todas son asíncronas y responden `null` o el motivo; las pantallas ya esperan esa respuesta y la muestran.
`transact` es el lugar de la transacción: leer, decidir y escribir sin nadie en medio.

## Lo que la base debe impedir sola

Revisar en el código no basta cuando dos personas confirman a la vez. Propuesta para PostgreSQL, **sin ejecutar todavía**:

```sql
create table reservas (
  id            uuid primary key default gen_random_uuid(),
  fecha         date not null,
  hora          time not null,
  duracion_min  integer not null check (duracion_min > 0),
  estado        text not null check (estado in ('pendiente', 'confirmada', 'finalizada', 'cancelada')),
  servicio      text not null,
  cliente       text not null,
  telefono      text not null check (telefono ~ '^[0-9]{8}$'),
  perro         text not null,
  raza          text not null default '',
  tamano        text not null,
  observaciones text not null default '',
  creada_en     timestamptz not null default now(),
  -- Dos reservas activas no pueden cruzarse: la misma regla que `crosses`.
  exclude using gist (
    tsrange(fecha + hora, fecha + hora + make_interval(mins => duracion_min)) with &&
  ) where (estado <> 'cancelada')
);
```

Si la base rechaza la reserva por esto, `store.ts` responde «Las HH:MM ya no están disponibles.»

## Qué ve cada quién

- **Público** (`useAgenda`): configuración, fechas y, de cada reserva, solo fecha, hora, duración y estado. El tipo
  `Agenda` ya impide que esas pantallas usen nombres o teléfonos; en el servidor, la consulta no debe ni traerlos.
- **Panel** (`useDB`): todo, con sesión iniciada.

## Qué falta para usarla de verdad

1. Inicio de sesión para `/admin`, comprobado en el servidor en cada operación del panel.
2. Qué mostrar si no se puede leer: hoy solo existen «cargando» y «listo».
3. Enterarse de los cambios ajenos: hoy avisa el navegador entre pestañas; habrá que volver a consultar o escuchar la base.
4. Un límite de solicitudes en `requestBooking`, que queda abierta al público.
5. La hora de Chile (`nowInChile`) calculada en el servidor, no en el teléfono del cliente.
6. Avisar a los clientes, y cuidar sus datos: guardar nombres y teléfonos reales obliga a cumplir la ley chilena de
   datos personales.

## Por decidir con el negocio

- **¿Se atiende un perro a la vez?** Todo lo anterior asume que sí. Con dos mesas cambian la regla R1 y la restricción de la base.
- **¿Dura lo mismo cada servicio y tamaño?** Los datos ya lo permiten, porque cada reserva guarda su duración; falta la regla.

## Fuera a propósito

La hora que no existe la noche en que Chile adelanta el reloj (hallazgo 11 de Codex): es a medianoche y no se atiende.
