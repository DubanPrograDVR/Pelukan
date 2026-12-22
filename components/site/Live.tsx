'use client';

// Lo que cambia según la administración: próxima hora libre y horario de atención.
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { nextFree } from '@/lib/availability';
import { fromMinutes, shortDate, toMinutes, WEEK_ORDER, WEEKDAYS, addDays } from '@/lib/dates';
import { useAgenda, useNow } from '@/lib/store';
import styles from './Live.module.css';

export function NextFree() {
  const db = useAgenda();
  const now = useNow();
  if (!db || !now) return <span className={`skeleton ${styles.next}`} aria-label="Buscando la próxima hora libre" />;

  const next = nextFree(db, now);
  if (!next) return <p className={styles.next}>Por ahora no quedan horas. Escríbenos por WhatsApp.</p>;

  const day = next.date === now.date ? 'hoy' : next.date === addDays(now.date, 1) ? 'mañana' : shortDate(next.date).toLowerCase();
  return (
    <Link className={styles.next} href={`/reservar?fecha=${next.date}&hora=${next.time}`}>
      <Icon name="clock" />
      <span>Próxima hora libre: <strong>{day}, {next.time}</strong></span>
      <Icon name="right" />
    </Link>
  );
}

export function Hours() {
  const db = useAgenda();
  if (!db) return <div className="skeleton" style={{ height: '9rem' }} />;

  const { workDays, weekly, duration } = db.settings;
  // Agrupa días seguidos con el mismo horario: «Lunes a viernes».
  const rows: { days: number[]; hours: string }[] = [];
  for (const day of WEEK_ORDER) {
    const times = workDays.includes(day) ? weekly[day] : [];
    const hours = times.length ? `${times[0]} a ${fromMinutes(toMinutes(times[times.length - 1]) + duration)}` : 'Cerrado';
    const last = rows[rows.length - 1];
    if (last?.hours === hours) last.days.push(day);
    else rows.push({ days: [day], hours });
  }

  return (
    <dl className={styles.hours}>
      {rows.map(({ days, hours }) => (
        <div key={days[0]}>
          <dt>
            {WEEKDAYS[days[0]]}
            {days.length > 1 && ` ${days.length > 2 ? 'a' : 'y'} ${WEEKDAYS[days[days.length - 1]].toLowerCase()}`}
          </dt>
          <dd>{hours}</dd>
        </div>
      ))}
    </dl>
  );
}
