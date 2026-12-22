'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import styles from './AdminNav.module.css';

const LINKS: [string, string, IconName][] = [
  ['/admin', 'Resumen', 'home'],
  ['/admin/calendario', 'Calendario', 'calendar'],
  ['/admin/reservas', 'Reservas', 'list'],
  ['/admin/horarios', 'Horarios', 'clock'],
];

export function AdminNav() {
  const path = usePathname();
  return (
    <>
      <div className={styles.top}>
        <header className={styles.bar}>
          <Link href="/admin" className={styles.brand} aria-label="Administración de Pelukán">
            <Logo />
          </Link>
          <p>Maqueta: sin contraseña y con datos de ejemplo.</p>
          <Link href="/" className={styles.site}>Ver sitio</Link>
        </header>
        <div className="comb-edge" />
      </div>
      <nav className={styles.tabs} aria-label="Administración">
        {LINKS.map(([href, label, icon]) => (
          <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
            <Icon name={icon} size={22} />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
