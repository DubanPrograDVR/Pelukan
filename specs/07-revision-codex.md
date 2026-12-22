# Informe de revisión — Pelukán

Encontré **15 hallazgos**, de los cuales 4 son de gravedad alta. Los principales riesgos están en la integridad de las reservas, la modificación de horarios y la sincronización entre pestañas.

Las 8 pruebas existentes pasan y TypeScript no presenta errores. Sin embargo, hay situaciones que esas pruebas no cubren y que pude reproducir en memoria.

## Gravedad alta

### 1. Dos pestañas pueden confirmar reservas y perder una de ellas

**`lib/store.ts:64-72`** · F7, F8, R1

`commit()` lee los datos, aplica el cambio y escribe toda la base en `localStorage`. Estas operaciones no son atómicas. Dos pestañas pueden validar sobre la misma versión y sobrescribirse.

**Reproducción.** Abrir dos reservas en pestañas distintas y confirmar simultáneamente. Simulé ambas escrituras intercaladas. Las dos devolvieron éxito, pero solo quedó guardada una. También puede ocurrir con horarios diferentes.

**Corrección.** Serializar las modificaciones entre pestañas mediante Web Locks API, releyendo y validando dentro del bloqueo. Otra opción local es utilizar transacciones de IndexedDB.

### 2. Cambiar la duración o regenerar horarios permite reservas superpuestas

**`lib/actions.ts:108-116` · `lib/availability.ts:14-33`** · R2, R3

La comprobación `clash()` se aplica al agregar horas individuales, pero se omite al cambiar la duración, regenerar horarios o replicarlos.

**Reproducción.** Reservar las 10:30 con turnos de 90 minutos. Regenerar ese día de la semana comenzando a las 10:00. El sistema conserva la reserva y permite reservar también las 10:00. Lo reproduje en memoria.

Igualmente, aumentar la duración a 120 minutos deja disponibles las 09:00 y las 10:30.

**Corrección.** Centralizar la validación de solapamientos y ejecutarla después de cualquier modificación del horario, incluyendo `resetDay()`. Rechazar los cambios incompatibles e indicar qué reservas producen el conflicto.

### 3. Cambiar de día puede guardar una reserva en la fecha anterior

**`components/SlotPicker.tsx:23-26,59,85-89` · `components/admin/NewBookingDialog.tsx:35-42` · `components/admin/BookingDialog.tsx:51-54`**

El día mostrado se guarda en un estado interno, mientras que la fecha y hora seleccionadas permanecen en el componente padre.

**Reproducción.** En Nueva reserva, elegir el lunes 15 a las 10:30. Pulsar el martes 16 sin elegir otra hora y guardar. La reserva se registra el lunes. También afecta a la reprogramación. Comprobé que el selector conserva internamente esa discrepancia.

**Corrección.** Al cambiar de día, invalidar la hora anterior y comunicar la nueva fecha al padre. Deshabilitar el guardado hasta elegir una hora del día visible. Mostrar también la fecha en el botón de reprogramación.

### 4. Las fechas inexistentes permiten duplicar una reserva real

**`app/reservar/Wizard.tsx:35-38` · `app/admin/calendario/page.tsx:30-31` · `lib/dates.ts:5`** · R1, R4

La expresión regular acepta fechas como el 30 de febrero, el mes 00 y el día 00. JavaScript normaliza algunas fechas inexistentes y otras producen excepciones.

**Reproducción.** Entrar en `/reservar?fecha=2027-02-30&hora=09:00`, elegir servicio y completar la reserva. Después reservar el 2 de marzo a las 09:00. Comprobé que ambas fechas se guardan con claves distintas y se muestran como martes 2 de marzo.

**Corrección.** Crear una función común que valide la fecha mediante conversión UTC y comparación exacta con el valor original. Aplicarla tanto a los parámetros de URL como a las operaciones de reserva.

## Gravedad media

### 5. Editar una hora bloqueada la vuelve disponible

**`lib/actions.ts:65-78`** · F10

`saveTime()` modifica `slots`, pero deja intacta la lista `blocked`. Al eliminar una hora tampoco limpia su bloqueo.

**Reproducción.** Bloquear las 09:00 y modificarlas a las 08:30. La nueva hora queda disponible para clientes. Si se elimina la hora bloqueada y después se vuelve a crear, reaparece bloqueada.

**Corrección.** Actualizar conjuntamente `slots` y `blocked`. Trasladar el bloqueo cuando se edita el turno y eliminarlo cuando se borra.

### 6. Es posible finalizar una reserva futura y dejarla irrecuperable

**`lib/actions.ts:37-54` · `components/admin/BookingDialog.tsx:81-88`**

Una reserva confirmada puede marcarse como finalizada incluso si corresponde al próximo mes. Ese estado es irreversible y sigue ocupando el horario.

**Reproducción.** Crear una reserva para mañana, confirmarla y marcarla como finalizada. Después intentar cancelarla, trasladarla o liberar la hora. Todas esas operaciones quedan impedidas.

**Corrección.** Validar la fecha y hora de Chile en `setStatus()` antes de finalizar. Ocultar o deshabilitar la acción mientras la atención sea futura.

### 7. La reserva se guarda aunque se retroceda durante la confirmación

**`app/reservar/Wizard.tsx:117-129,150,159`** · F6

El temporizador de 600 ms continúa ejecutándose aunque el usuario retroceda, salga o empiece a modificar sus datos.

**Reproducción.** Pulsar Confirmar reserva e inmediatamente Atrás. El formulario anterior aparece, pero la reserva original termina guardándose. Reproduje la secuencia con el temporizador controlado en memoria.

**Corrección.** Eliminar el retraso artificial o cancelar el guardado pendiente al abandonar la pantalla. Definir claramente qué ocurre si se navega durante la confirmación.

### 8. El almacenamiento dañado puede romper la aplicación o borrar cambios

**`lib/store.ts:22-48` · `lib/availability.ts:53-56`**

La validación de los datos recuperados es superficial. Acepta estructuras incompletas y duraciones inválidas. Además, si falla la lectura del contenido, se pueden sobrescribir los datos con la demo.

**Reproducción.** Simular `pelukan:v1` con `settings.weekly` presente, pero sin `workDays`. La disponibilidad produce una excepción. Una duración de cero también deja el generador de horas en un bucle sin avance.

**Corrección.** Validar la estructura completa antes de utilizarla, exigir una duración positiva y proteger `generateTimes()`. Ante datos dañados, mostrar un estado de recuperación y conservar el contenido original hasta que se decida restablecerlo.

### 9. El botón Atrás puede quedarse aparentemente en la misma pantalla

**`app/reservar/Wizard.tsx:86-90,115`** · F6, F7

Cuando una hora se ocupa mientras el cliente completa sus datos, `replaceState()` sustituye el paso actual por el calendario, aunque ya exista otra entrada idéntica debajo.

**Reproducción.** Avanzar del calendario al formulario. Ocupar la hora desde otra pestaña. Tras el aviso, pulsar Atrás. El historial resultante contiene los pasos `1 → 2 → 2`, por lo que el primer retroceso permanece en el calendario.

**Corrección.** Recuperar la entrada anterior del calendario cuando ya exista y reservar `replaceState()` para accesos directos o historiales sin ese paso.

### 10. Se muestran horarios pasados y selecciones que ya no están disponibles

**`lib/availability.ts:22-33` · `components/SlotPicker.tsx:26,84-89`** · F5

Una reserva tiene prioridad sobre el estado `pasado`. El selector, por su parte, solo filtra las horas cuyo estado sea exactamente `pasado`.

Además, una hora seleccionada que acaba de ocuparse puede seguir mostrando «Elegida».

**Reproducción.** A mediodía, consultar un día con una reserva de las 10:30. Esa hora sigue apareciendo. También se puede seleccionar una hora y ocuparla desde otra pestaña sin abandonar el calendario.

**Corrección.** Filtrar mediante `isPast()` independientemente del estado de la reserva. Mostrar «Elegida» únicamente cuando el turno siga disponible y limpiar las selecciones invalidadas.

### 11. Se pueden reservar horas inexistentes durante el cambio de hora de Chile

**`lib/dates.ts:7-22` · `lib/availability.ts:19-33`** · R4

La obtención de la hora actual utiliza correctamente `America/Santiago`, pero las horas futuras se comparan como texto sin verificar que existan en esa zona horaria.

**Reproducción.** Según los datos horarios del entorno instalado, el 5 de septiembre de 2027 se pasa de las 23:59 del día anterior a la 01:00. Comprobé que el sistema permite crear y reservar las 00:30 de ese día.

**Corrección.** Validar la combinación de fecha y hora en `America/Santiago` antes de ofrecerla o reservarla. Añadir pruebas para ambos cambios estacionales.

### 12. El teléfono puede guardarse con un número incorrecto

**`components/ClientFields.tsx:10-14,57-58`**

La normalización recorta a ocho dígitos después de cada pulsación. Esto impide reconocer correctamente el prefijo internacional cuando se escribe manualmente.

**Reproducción.** Escribir dígito a dígito `+56912345678`. La función termina conservando `56912345`, que supera la validación. Al pegar el mismo número completo, conserva correctamente `12345678`.

**Corrección.** Conservar el valor introducido mientras se escribe y normalizarlo al perder el foco o validar. Aceptar explícitamente los formatos local, nacional e internacional.

### 13. Los bordes de los campos tienen contraste insuficiente

**`app/globals.css:12,100-108` · `components/ClientFields.module.css:11`** · WCAG AA

El borde `#ded6cb` sobre blanco tiene una relación de contraste de **1,44:1**. En campos blancos sobre fondo blanco, ese borde es necesario para reconocer sus límites y queda por debajo del mínimo de 3:1 aplicable a componentes de interfaz.

**Reproducción.** Revisar los campos vacíos del formulario sin foco, especialmente nombre, raza y observaciones. Medir el contraste entre borde y fondo.

**Corrección.** Introducir un color específico para los bordes interactivos que alcance 3:1. Mantener el color actual para separadores decorativos.

## Gravedad baja

### 14. La portada puede anunciar que no quedan horas cuando sí existen

**`lib/availability.ts:40-46` · `components/SlotPicker.tsx:11,39` · `components/site/Live.tsx:16-17`** · F1

`nextFree()` busca durante 60 días, mientras que el calendario permite navegar hasta tres meses adicionales.

**Reproducción.** Desactivar los días habituales y agregar una única hora dentro de 65 días. Comprobé que la portada devuelve ausencia de disponibilidad aunque el calendario permite alcanzar esa fecha.

**Corrección.** Compartir el mismo límite de búsqueda entre la portada y el calendario. Esto también elimina dos criterios independientes para una misma regla.

### 15. El enlace para saltar al contenido permanece invisible al recibir foco

**`app/page.tsx:37` · `app/globals.css:60-62`** · WCAG AA, teclado

El enlace «Saltar al contenido» utiliza `.sr-only`, que lo recorta permanentemente. No existe una regla que lo haga visible al recibir foco.

**Reproducción.** Abrir la portada y pulsar Tab por primera vez. El foco llega al enlace, pero el usuario de teclado no puede identificar visualmente dónde está.

**Corrección.** Crear una clase específica para el enlace de salto o aplicar el recorte únicamente mientras no tenga foco.

---

## Comprobaciones realizadas

| Comprobación | Resultado |
|---|---|
| Lectura de `AGENTS.md` y documentación local de Next.js | Completada |
| Revisión de requisitos, diseño y validación previa | Completada |
| Revisión de `app/`, `components/` y `lib/` | Completada |
| Pruebas automatizadas existentes | 8/8 correctas |
| TypeScript con `--noEmit --incremental false` | Sin errores |
| Pruebas adicionales en memoria | Reprodujeron los principales fallos |
| Archivos modificados | Ninguno |

## Qué no pude comprobar

- El comportamiento real en navegadores, teléfonos físicos y distintos tamaños de pantalla.
- La sincronización simultánea entre pestañas reales. La comprobé mediante escrituras intercaladas sobre almacenamiento simulado.
- La navegación nativa del navegador integrada con Next.js. Comprobé la lógica del historial mediante una simulación en memoria.
- Lectores de pantalla, recorrido completo con teclado y cumplimiento integral de WCAG AA.
- La compilación de producción y el funcionamiento del servidor, conforme a tus instrucciones.

**Prioridad recomendada:** corregir primero los hallazgos 1 a 4 e incorporar pruebas de regresión para ellos. Son los que pueden provocar pérdidas de reservas, turnos incompatibles o citas registradas en fechas equivocadas.