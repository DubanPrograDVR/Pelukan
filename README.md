# Pelukán · maqueta de reservas

```bash
npm install
npm run dev     # http://localhost:3000 (si está ocupado, Next usa el siguiente y lo indica)
npm test
```

Para mostrarla, mejor la versión compilada, que es más liviana: `npm run build` y luego `npm start -- -p 3100`.

- `/` sitio · `/reservar` reserva · `/admin` administración (sin contraseña).
- Los datos viven en el navegador (localStorage): lo que se reserve en un teléfono no aparece en otro equipo.
  Para mostrarla, usa el mismo navegador para reservar y administrar.
- «Restablecer demo», al final del resumen de administración, vuelve a los datos de ejemplo. Úsalo antes de
  mostrarla: las reservas de ejemplo se crean a partir del día en que se cargan.
- El botón de WhatsApp apunta al número real del negocio; el mensaje no se envía solo.
- Textos, servicios, fotos: `lib/content.ts`. Datos de ejemplo: `lib/seed.ts`. Especificaciones: `specs/`; el paso a una
  base de datos real está en `specs/08-datos.md`.
