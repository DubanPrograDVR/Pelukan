'use client';

import { useEffect, useState } from 'react';
import { serviceName, sizeName } from '@/lib/content';
import { shortDate } from '@/lib/dates';
import type { Booking, BookingStatus, DB } from '@/lib/types';
import { useDB, useNow } from '@/lib/store';
import styles from '@/app/admin/admin.module.css';

export const STATUS: Record<BookingStatus, string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  finalizada: 'Finalizada',
  cancelada: 'Cancelada',
};

export const StatusBadge = ({ status }: { status: BookingStatus }) => (
  <span className={`badge badge-${status}`}>{STATUS[status]}</span>
);

export const byDateTime = (a: Booking, b: Booking) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);

export function BookingRow({ booking, showDate, onOpen }: { booking: Booking; showDate?: boolean; onOpen: (id: string) => void }) {
  return (
    <button type="button" className={styles.row} onClick={() => onOpen(booking.id)}>
      <span className={styles.when}>
        <strong>{booking.time}</strong>
        {showDate && <span>{shortDate(booking.date)}</span>}
      </span>
      <span className={styles.who}>
        <strong>{booking.petName}</strong>
        <span>
          {serviceName(booking.serviceId)} · {sizeName(booking.size)} · {booking.ownerName}
        </span>
      </span>
      <StatusBadge status={booking.status} />
    </button>
  );
}

/** Espera un cambio, avisa cómo le fue y responde si resultó. */
export type Run = (saving: Promise<string | null>, done: string) => Promise<boolean>;

/** Aviso breve al pie, para confirmar o explicar por qué no se pudo. */
export function useNotice() {
  const [text, setText] = useState('');
  useEffect(() => {
    if (!text) return;
    const id = setTimeout(() => setText(''), 5000);
    return () => clearTimeout(id);
  }, [text]);
  const notice = (
    <p className={styles.toast} role="status" data-show={!!text}>{text}</p>
  );
  const run: Run = async (saving, done) => {
    const problem = await saving;
    setText(problem ?? done);
    return !problem;
  };
  return [notice, setText, run] as const;
}

/** Espera los datos del navegador antes de dibujar una pantalla. */
export function WithData({ children }: { children: (db: DB, now: { date: string; time: string }) => React.ReactNode }) {
  const db = useDB();
  const now = useNow();
  if (!db || !now) {
    return (
      <div className={styles.stack} role="status">
        <span className="sr-only">Cargando</span>
        <div className="skeleton" style={{ height: '3rem', maxWidth: '20rem' }} />
        <div className="skeleton" style={{ height: '18rem' }} />
      </div>
    );
  }
  return children(db, now);
}
