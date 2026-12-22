'use client';

import { useState } from 'react';
import { BookingDialog } from '@/components/admin/BookingDialog';
import { NewBookingDialog } from '@/components/admin/NewBookingDialog';
import { BookingRow, byDateTime, useNotice, WithData } from '@/components/admin/shared';
import { Icon } from '@/components/Icon';
import type { Booking, DB, Now } from '@/lib/types';
import styles from '../admin.module.css';

type Filter = 'proximas' | 'hoy' | 'pendientes' | 'anteriores' | 'canceladas';

const FILTERS: [Filter, string, (b: Booking, today: string) => boolean][] = [
  ['proximas', 'Próximas', (b, today) => b.date >= today && (b.status === 'pendiente' || b.status === 'confirmada')],
  ['hoy', 'Hoy', (b, today) => b.date === today && b.status !== 'cancelada'],
  ['pendientes', 'Por confirmar', (b) => b.status === 'pendiente'],
  ['anteriores', 'Anteriores', (b, today) => b.status === 'finalizada' || (b.date < today && b.status !== 'cancelada')],
  ['canceladas', 'Canceladas', (b) => b.status === 'cancelada'],
];

/** Sin tildes ni mayúsculas, para que «simon» encuentre a «Simón». */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export default function Page() {
  return <WithData>{(db, now) => <Bookings db={db} now={now} />}</WithData>;
}

function Bookings({ db, now }: { db: DB; now: Now }) {
  const [filter, setFilter] = useState<Filter>('proximas');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState('');
  const [adding, setAdding] = useState(false);
  const [notice, notify] = useNotice();

  const term = plain(query.trim());
  const match = FILTERS.find(([id]) => id === filter)![2];
  const found = db.bookings
    .filter((b) => match(b, now.date) && plain(`${b.petName} ${b.ownerName}`).includes(term))
    .sort(byDateTime);
  if (filter === 'anteriores' || filter === 'canceladas') found.reverse();

  return (
    <div className={styles.stack}>
      <div className={styles.heading}>
        <h1>Reservas</h1>
        <button type="button" className="btn" onClick={() => setAdding(true)}><Icon name="plus" /> Nueva reserva</button>
      </div>

      <div className="choices" role="group" aria-label="Mostrar">
        {FILTERS.map(([id, label, test]) => (
          <button key={id} type="button" className="chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label} ({db.bookings.filter((b) => test(b, now.date)).length})
          </button>
        ))}
      </div>
      <input type="search" className={`input ${styles.search}`} aria-label="Buscar por nombre del perro o del cliente" placeholder="Buscar por perro o cliente" value={query} onChange={(e) => setQuery(e.target.value)} />

      {found.length ? (
        <ul className={styles.list} aria-live="polite">
          {found.map((b) => <li key={b.id}><BookingRow booking={b} showDate onOpen={setOpenId} /></li>)}
        </ul>
      ) : (
        <p className="empty" role="status">{term ? `Nadie coincide con «${query}» en esta lista.` : 'No hay reservas en esta lista.'}</p>
      )}

      {openId && <BookingDialog db={db} now={now} id={openId} onClose={() => setOpenId('')} />}
      {adding && <NewBookingDialog db={db} now={now} onClose={() => setAdding(false)} onSaved={notify} />}
      {notice}
    </div>
  );
}
