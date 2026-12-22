'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BookingDialog } from '@/components/admin/BookingDialog';
import { NewBookingDialog } from '@/components/admin/NewBookingDialog';
import { BookingRow, byDateTime, useNotice, WithData } from '@/components/admin/shared';
import { Icon } from '@/components/Icon';
import { setStatus } from '@/lib/actions';
import { freeCount } from '@/lib/availability';
import { addDays, longDate, startOfWeek, WEEKDAYS, weekday } from '@/lib/dates';
import { commit, resetDemo } from '@/lib/store';
import type { Booking, DB, Now } from '@/lib/types';
import styles from './admin.module.css';

export default function Page() {
  return <WithData>{(db, now) => <Dashboard db={db} now={now} />}</WithData>;
}

function Dashboard({ db, now }: { db: DB; now: Now }) {
  const [openId, setOpenId] = useState('');
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, notify] = useNotice();

  const active = db.bookings.filter((b) => b.status !== 'cancelada').sort(byDateTime);
  const today = active.filter((b) => b.date === now.date);
  const upcoming = active.filter((b) => b.date > now.date && b.status !== 'finalizada');
  const pending = active.filter((b) => b.status === 'pendiente');
  const freeWeek = Array.from({ length: 7 }, (_, i) => freeCount(db, addDays(now.date, i), now)).reduce((a, b) => a + b, 0);

  const stats: [string, number][] = [
    ['Reservas de hoy', today.length],
    ['Próximas reservas', upcoming.length],
    ['Horas libres (7 días)', freeWeek],
    ['Confirmadas por atender', active.filter((b) => b.status === 'confirmada').length],
    ['Canceladas', db.bookings.length - active.length],
  ];

  const confirm = (b: Booking) => notify(commit((data) => setStatus(data, b.id, 'confirmada')) ?? `Hora de ${b.petName} confirmada.`);

  return (
    <div className={styles.stack}>
      <div className={styles.heading}>
        <h1>{longDate(now.date)}</h1>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          <Icon name="plus" /> Nueva reserva
        </button>
      </div>

      <dl className={styles.stats}>
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.columns}>
        <div className={styles.stack}>
          <section className={styles.block}>
            <h2>Atenciones de hoy</h2>
            {today.length ? (
              <ul className={styles.list}>
                {today.map((b) => <li key={b.id}><BookingRow booking={b} onOpen={setOpenId} /></li>)}
              </ul>
            ) : (
              <p className="empty">Hoy no hay reservas. Las horas libres se ven en el <Link href="/admin/calendario">calendario</Link>.</p>
            )}
          </section>

          <section className={styles.block}>
            <h2>Por confirmar</h2>
            {pending.length ? (
              <ul className={styles.list}>
                {pending.map((b) => (
                  <li key={b.id} className={styles.pending}>
                    <BookingRow booking={b} showDate onOpen={setOpenId} />
                    <button type="button" className="btn btn-sm" onClick={() => confirm(b)}>
                      Confirmar<span className="sr-only"> la hora de {b.petName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">Todo confirmado.</p>
            )}
          </section>
        </div>

        <div className={styles.stack}>
          <WeekChart active={active} now={now} />
          <section className={styles.block}>
            <h2>Lo que viene</h2>
            {upcoming.length ? (
              <ul className={styles.list}>
                {upcoming.slice(0, 4).map((b) => <li key={b.id}><BookingRow booking={b} showDate onOpen={setOpenId} /></li>)}
              </ul>
            ) : (
              <p className="empty">No hay reservas para los próximos días.</p>
            )}
            <Link href="/admin/reservas" className="btn btn-line">Ver todas las reservas</Link>
          </section>
        </div>
      </div>

      <section className={styles.reset}>
        {resetting ? (
          <>
            <p>Se borran tus cambios y vuelven los datos de ejemplo.</p>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                notify(resetDemo() ?? 'Demo restablecida.');
                setResetting(false);
              }}
            >
              Sí, restablecer
            </button>
            <button type="button" className="btn btn-line btn-sm" onClick={() => setResetting(false)}>No</button>
          </>
        ) : (
          <button type="button" className="btn btn-line btn-sm" onClick={() => setResetting(true)}>Restablecer demo</button>
        )}
      </section>

      {openId && <BookingDialog db={db} now={now} id={openId} onClose={() => setOpenId('')} />}
      {adding && <NewBookingDialog db={db} now={now} onClose={() => setAdding(false)} onSaved={notify} />}
      {notice}
    </div>
  );
}

/** Reservas por día de la semana en curso. Una sola serie: un solo color. */
function WeekChart({ active, now }: { active: Booking[]; now: Now }) {
  const monday = startOfWeek(now.date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, name: WEEKDAYS[weekday(date)], count: active.filter((b) => b.date === date).length };
  });
  const total = days.reduce((a, d) => a + d.count, 0);
  const max = Math.max(4, ...days.map((d) => d.count));
  const peak = Math.max(...days.map((d) => d.count));

  return (
    <section className={styles.block}>
      <h2>Esta semana</h2>
      <p className="hint">{total === 1 ? '1 reserva' : `${total} reservas`} de lunes a domingo.</p>
      <div className={styles.chart}>
        {days.map((d) => (
          <Link
            key={d.date}
            href={`/admin/calendario?vista=dia&fecha=${d.date}`}
            className={styles.column}
            data-today={d.date === now.date}
            aria-label={`${d.name}: ${d.count} ${d.count === 1 ? 'reserva' : 'reservas'}. Ver el día.`}
          >
            <span className={styles.plot}>
              <span className={styles.bar} style={{ height: `${(d.count / max) * 100}%` }}>
                <span className={styles.value} data-always={d.date === now.date || (d.count === peak && peak > 0)}>{d.count}</span>
              </span>
            </span>
            <span className={styles.day}>{d.name.slice(0, 2)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
