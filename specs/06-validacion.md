# 6. Validación y refinamiento (22-12-2026)

## Comprobado
- `npm test` 13/13, `tsc --noEmit` y `next build` sin errores; consola del navegador sin errores. Al romper a propósito
  14 reglas, una por una, las pruebas lo detectan.
- Los hallazgos de Codex, uno por uno, en Edge sin ventana: clics y teclas reales, y dos pestañas a la vez (tabla de abajo).
- Las 7 páginas a 320, 390, 768 y 1536 px: sin desbordes, con el borde de peine, quieto en todas menos en la portada.
- Peine de la portada: sin costura ni rendija, sigue aunque la página esté ocupada y se detiene con «reducir movimiento».
- Pantallas chicas (320×568 y 390×664): el aviso de hora perdida y los errores al guardar quedan a la vista.
- Horas al reservar, a 320×568, 360×560, 390×664 y 390×844: se ven todas al tocar un día, en la primera y la última semana
  del mes, y al elegir una la barra no tapa ninguna.
- Aviso «Baja para ver las horas»: aparece a 667×280 y a 390×500 con letra al 130 %, lleva a la primera hora libre, se va al
  bajar y no sale en un teléfono normal, con la hora ya elegida ni en un mes sin día elegido.
- Administración → cliente: hora creada, eliminada o bloqueada y día bloqueado se reflejan.
- Reservas: confirmar, reprogramar, finalizar, cancelar y anotar a mano.
- Contraste de textos, nombres de controles y tamaño de toque, con un script; ahora también los bordes: 3,33:1 o más.
- Teclado: «Saltar al contenido», primeros pasos de la reserva y foco al título al cambiar de pantalla.
- Textos y nombres muy largos.

## Hallazgos de Codex

| N.º | Qué pasaba | Cómo quedó |
|---|---|---|
| 1 | Dos pestañas a la vez podían perder una reserva | Leer, decidir y escribir van en un candado; a la misma hora gana una y a la otra se le avisa |
| 2 | Turnos encima de una reserva al cambiar la duración o regenerar | La hora que se cruza no se ofrece, y el panel dice por qué |
| 3 | Al cambiar de día se guardaba en el anterior | Cambiar de día descarta la hora; el botón y el aviso dicen día y hora |
| 4 | Fechas que no existen, escritas en la dirección | Se rechazan en la regla, igual que las posteriores al tercer mes (esto no estaba en el informe) |
| 5 | Editar una hora bloqueada la liberaba | El bloqueo acompaña a la hora |
| 6 | Se podía finalizar una cita futura | Solo desde que empieza |
| 7 | Se guardaba aunque se volviera atrás | Sin espera artificial; si igual se retrocede, al terminar se muestra que quedó reservada |
| 8 | Datos dañados del navegador | Se vuelve al ejemplo; si no se puede guardar, lo dice |
| 9 | Atrás parecía no responder | Se vuelve al calendario que ya estaba en el historial |
| 10 | Horas pasadas a la vista y «Elegida» sin estar libre | Se ocultan, y la marca se va |
| 11 | Hora inexistente por el cambio de hora | Sin corregir: es a medianoche y no se atiende |
| 12 | Teléfono escrito con +569 | Quedan los 8 dígitos, se escriba como se escriba |
| 13 | Bordes de campos con 1,44:1 | 3,33:1 o más |
| 14 | Portada sin horas a más de 60 días | Busca hasta donde llega el calendario |
| 15 | «Saltar al contenido» invisible | Aparece con el primer Tab |

## Corregido al validar
Chapita sin estilo; botón de cabecera partido y repetido en celular; días del calendario ovalados y dos columnas
que no se activaban; espacios sueltos guardados como observaciones; formulario del panel que hablaba como al
cliente; salto directo al resumen tras una hora tomada; días pasados sin distinguir en la vista de mes.
En la segunda vuelta: primer diente sin pintar al completar la reserva; aviso de hora perdida fuera de la vista en
celulares chicos; errores del panel lejos del botón; logo a distinta altura según la página.

## Decisiones
- El gráfico semanal no repite una tabla: cada barra es un enlace que anuncia día y cantidad.
- El peine de la portada no para, como se pidió. Se detiene con la opción «reducir movimiento» del sistema (en Windows,
  «Efectos de animación» apagados). No hay un botón de pausa en la página, que WCAG 2.2.2 pediría al pie de la letra.

## No comprobado
Teléfono físico (tampoco la fluidez del peine), Safari de iOS, Firefox, lector de pantalla real y el tiempo de reserva con
una persona real. De los iconos de servicio y el carrusel de retratos, que se agregaron aparte el mismo día, solo se
comprobó que la reserva funciona con ellos y que la portada no se desborda.

## Por confirmar con el negocio
Si se atiende un perro a la vez (las reglas lo asumen); servicios, horarios, duración, respuestas frecuentes y «Tu visita,
paso a paso» con sus requisitos, como las vacunas (hoy son ejemplos); logo original (el actual está redibujado);
fotos de antes y después (`beforeAfter` en `lib/content.ts`; la sección aparece sola); si «Te Buscamos» es retiro a domicilio.
