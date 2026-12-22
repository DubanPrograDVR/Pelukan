import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible_Next, Quicksand } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const display = Quicksand({ subsets: ['latin'], variable: '--font-display' });
// Next no tiene métricas de respaldo para esta fuente todavía.
const body = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--font-body', adjustFontFallback: false });

export const metadata: Metadata = {
  title: { default: 'Pelukán · Peluquería canina en Molina', template: '%s · Pelukán' },
  description: 'Reserva tu hora en Pelukán, peluquería canina y pet shop en Molina, Región del Maule.',
  // Es una maqueta: que no aparezca en buscadores con datos de ejemplo.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#d3eaed' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CL" className={`${display.variable} ${body.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
