# 2. Requisitos

## Funcionales

### Sitio (`/`)
- F1 Cabecera con navegación y «Reservar hora»; portada con propuesta de valor y próxima hora libre.
- F2 Servicios, la visita paso a paso (con qué preparar), presentación, galería, retratos de temporada, preguntas, horarios, ubicación, contacto y pie.
- F3 Enlaces a WhatsApp e Instagram. Antes/después solo si hay pares de fotos.

### Reserva (`/reservar`)
- F4 Cuatro pantallas: servicio → día y hora → datos del dueño y del perro → resumen y éxito.
- F5 Calendario mensual que distingue días con y sin horas; horas reservadas o bloqueadas deshabilitadas; nada en el pasado.
- F6 Volver atrás (botón propio o del teléfono) sin perder datos.
- F7 Al confirmar se vuelve a validar el horario; si se ocupó, se avisa y se elige otro.
- F8 La reserva entra «pendiente», ocupa el horario y aparece en administración.

### Administración (`/admin`)
- F9 Resumen: hoy, próximas, horas libres, confirmadas, canceladas y actividad semanal.
- F10 Calendario día/semana/mes: agregar, editar, eliminar y bloquear horas; bloquear días.
- F11 Horario habitual: días de atención, duración del turno, generar y replicar horarios.
- F12 Reservas: ver todos los datos; confirmar, cancelar, reprogramar, finalizar; crear a mano.
- F13 Restablecer la demo.

## Reglas
- R1 Un horario admite una sola reserva activa (todo estado salvo «cancelada»), y dos reservas activas no se cruzan.
- R2 Una hora nueva o editada no puede cruzarse con otra. Si al cambiar la duración o regenerar el horario una hora queda
  topando con una reserva, deja de ofrecerse.
- R3 No se elimina ni bloquea una hora con reserva: primero se cancela o reprograma.
- R4 «Pasado» se calcula con la hora de Chile (America/Santiago).
- R5 Bloquear un día no borra reservas; se muestran para gestionarlas.
- R6 El bloqueo acompaña a la hora: se mueve al editarla y se va al eliminarla.
- R7 Una atención se finaliza solo desde que empieza.
- R8 La web ofrece horas del mes en curso y los tres siguientes; el panel puede anotar más lejos.
- R9 La duración queda fija en cada reserva.

## No funcionales
- Mobile first desde 320 px; escritorio aprovechado.
- WCAG AA, teclado completo, movimiento reducido.
- Estados de carga, error, éxito y vacío.
- Sin librerías de estilos, calendario ni estado.

## Fuera de alcance
Backend, base de datos, login, pagos, correos, API de WhatsApp, notificaciones, duración distinta por tamaño.
