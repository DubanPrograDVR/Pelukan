# 3. Diseño

## Idea
El local en pantalla: pared celeste, café del logo, el peine como firma y cada perro con su chapita.

## Color (tema claro: se usa de día, en el celular)
- Café `#3c2a14`: texto y acciones principales.
- Turquesa `#5c9f99` (franja del logo): acentos grandes. `#22605a` para texto y bordes.
- Celeste `#d3eaed`: campos completos (portada, galería, reserva).
- Borde `#94836f`: contorno de campos y botones de opción (3:1 o más sobre blanco y celeste suave).
- Blanco. Estados: verde libre, rojo reservado, gris rayado bloqueado; siempre con texto, nunca solo color.

## Tipografía
- Títulos: Quicksand 700, la misma voz redondeada del logo.
- Texto: Atkinson Hyperlegible Next, pensada para leerse sin esfuerzo.

## Firma
- Peine: borde dentado bajo el encabezado o el campo celeste, en todas las páginas. Solo el de la portada avanza, como un
  tren; los demás van quietos. En la reserva ese mismo borde es el avance: el café entra un cuarto por paso.
- Chapita redonda con el nombre real del perro sobre las fotos.

## Movimiento (criterios de Emil Kowalski)
- Presión: `scale(.97)` en 140 ms. Entradas: `cubic-bezier(.23,1,.32,1)`, 180–260 ms.
- Un solo momento de celebración: el visto bueno al reservar.
- Peine de la portada: 32 px por segundo (un diente cada medio segundo), constante y sin fin, solo con `transform`.
- En administración, casi nada se anima (uso repetido). `prefers-reduced-motion` quita desplazamientos.

## UX
- Un toque elige servicio y avanza; el primer día con horas viene seleccionado.
- Las horas se abren justo debajo de la semana del día tocado, con una punta que lo señala; con ancho suficiente van al
  costado. Las semanas que ya pasaron no se muestran, y la barra «Continuar» aparece en el celular recién al elegir la hora.
- Si la primera hora libre queda fuera de la pantalla (celular bajo o de lado, letra grande), flota el aviso «Baja para ver
  las horas». Su flecha rebota cuatro veces, al tocarlo lleva a esa hora y se va apenas se ve; si todo cabe, no aparece.
- Campos grandes, teclado correcto en cada uno, errores junto al campo y con solución.
- En escritorio la reserva muestra el resumen al costado; en el celular, una línea arriba.
- Botón «Reservar hora» fijo abajo en el celular.
