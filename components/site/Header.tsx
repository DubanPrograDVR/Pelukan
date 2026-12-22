'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { whatsappLink } from '@/lib/content';
import styles from './Header.module.css';

const LINKS = [
  ['#servicios', 'Servicios'],
  ['#fotos', 'Fotos'],
  ['#preguntas', 'Preguntas'],
  ['#visitanos', 'Horarios y ubicación'],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 520);
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('keydown', escape);
    };
  }, []);

  return (
    <>
      <header className={styles.header}>
        <div className={`wrap ${styles.bar}`}>
          <Link href="/" className={styles.brand} aria-label="Pelukán, inicio">
            <Logo />
          </Link>
          <nav id="menu" className={styles.nav} data-open={open} aria-label="Secciones">
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
            ))}
          </nav>
          <Link href="/reservar" className={`btn btn-sm ${styles.cta}`}>Reservar hora</Link>
          <button type="button" className={`btn btn-line btn-icon ${styles.toggle}`} aria-expanded={open} aria-controls="menu" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </header>

      {/* En el celular la acción principal acompaña al bajar. */}
      <div className={styles.dock} data-show={scrolled} inert={!scrolled}>
        <Link href="/reservar" className="btn btn-lg">Reservar hora</Link>
        <a className="btn btn-line btn-icon btn-lg" href={whatsappLink('Hola, quiero hacer una consulta sobre la peluquería.')} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp">
          <Icon name="whatsapp" size={24} />
        </a>
      </div>
    </>
  );
}
