# 6. Validación y refinamiento (22-12-2026)

## Comprobado
- `npm test` 8/8, `tsc --noEmit` y `next build` sin errores ni avisos; consola del navegador sin errores.
- Reserva completa: validación de campos, atrás del navegador sin perder datos, confirmación, aparece en administración como pendiente.
- Hora tomada por otro mientras se llenaban los datos: avisa, vuelve al calendario y conserva todo.
- Administración → cliente: hora creada, eliminada o bloqueada y día bloqueado se reflejan.
- Reservas: confirmar, reprogramar, finalizar, cancelar y anotar a mano.
- Anchos 320 y 390 px sin desbordes (en marco del navegador, no en un teléfono). Escritorio a 1536 px.
- Contraste, nombres de controles y tamaño de toque revisados con un script en todas las pantallas.
- Teclado en los primeros pasos de la reserva: foco visible y foco al título al cambiar de pantalla.
- Textos y nombres muy largos.

## Corregido al validar
Chapita sin estilo; botón de cabecera partido y repetido en celular; días del calendario ovalados y dos columnas
que no se activaban; espacios sueltos guardados como observaciones; formulario del panel que hablaba como al
cliente; salto directo al resumen tras una hora tomada; días pasados sin distinguir en la vista de mes.

## Decisiones
- El detector de Impeccable marca el borde del peine de avance como «borde de acento»: es el lomo del peine del logo, se queda.
- El gráfico semanal no repite una tabla: cada barra es un enlace que anuncia día y cantidad.

## No comprobado
Teléfono físico, Safari de iOS, Firefox, lector de pantalla real y el tiempo de reserva con una persona real.

## Por confirmar con el negocio
Servicios, horarios, duración y respuestas frecuentes (hoy son ejemplos); logo original (el actual está redibujado);
fotos de antes y después (`beforeAfter` en `lib/content.ts`; la sección aparece sola); si «Te Buscamos» es retiro a domicilio.
