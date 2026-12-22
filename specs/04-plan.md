# 4. Plan técnico

```
app/            layout, globals.css, page (inicio), reservar/, admin/{,calendario,horarios,reservas}
components/     Logo, iconos, Calendario, Horas, CamposReserva, Dialogo, Estado
lib/            types, dates, availability (+test), store, content
public/fotos/
```

## Datos (`localStorage`, clave `pelukan:v1`)
- `settings`: días de atención, duración, horario semanal.
- `overrides[fecha]`: día bloqueado, horas propias, horas bloqueadas.
- `bookings[]`.

El estado de cada hora **no se guarda**: se deriva de esos tres (`lib/availability.ts`), así no puede desincronizarse.

## Estado
`useSyncExternalStore` sobre localStorage: el primer render muestra carga y el evento `storage` sincroniza pestañas. Cada cambio relee antes de escribir.

## Navegación de la reserva
Paso en `?paso=` con `history.pushState`: el botón atrás del teléfono funciona y el formulario no se desmonta.

## Pruebas
`node --test` sobre disponibilidad y reglas R1–R5. Revisión visual en Chrome a 390 px y escritorio.
