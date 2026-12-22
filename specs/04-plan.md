# 4. Plan técnico

```
app/            layout, globals.css, page (inicio), reservar/, admin/{,calendario,horarios,reservas}
components/     Logo, iconos, Calendario, Horas, CamposReserva, Dialogo, Estado
lib/            types, dates, availability (+test), actions, store, seed, content
public/fotos/
```

## Datos (`localStorage`, clave `pelukan:v2`)
- `settings`: días de atención, duración, horario semanal.
- `overrides[fecha]`: día bloqueado, horas propias, horas bloqueadas.
- `bookings[]`, cada una con su duración.

El estado de cada hora **no se guarda**: se deriva de esos tres (`lib/availability.ts`), así no puede desincronizarse.

## Estado
`useSyncExternalStore` sobre localStorage: el primer render muestra carga y el evento `storage` sincroniza pestañas. Cada operación es asíncrona y lee, decide y escribe dentro de un candado
(`navigator.locks`), el lugar de la futura transacción. Cómo pasar a una base real: `08-datos.md`.

## Navegación de la reserva
Paso en `?paso=` con `history.pushState`: el botón atrás del teléfono funciona y el formulario no se desmonta.
Cada entrada recuerda dónde quedó el calendario, para volver a él si se pierde la hora.

## Pruebas
`node --test` sobre disponibilidad y reglas R1–R9. Revisión visual en Chrome a 390 px y escritorio.
