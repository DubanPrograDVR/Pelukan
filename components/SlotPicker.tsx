'use client';

import { useState } from 'react';
import { daySlots, freeCount, isPast, lastMonth, nextFree } from '@/lib/availability';
import { addMonths, longDate, monthGrid, monthName } from '@/lib/dates';
import type { Agenda, Now } from '@/lib/types';
import { Icon } from './Icon';
import styles from './SlotPicker.module.css';

// A quien reserva le da igual si la hora la ocupa esa reserva u otra que la pisa.
const LABELS = { disponible: 'Disponible', reservado: 'Reservado', cruzado: 'Reservado', bloqueado: 'Bloqueado', pasado: 'Pasó' };

type Props = {
  db: Agenda;
  now: Now;
  date: string;
  time: string;
  /** Con la hora vacía cuando solo cambió el día: la anterior ya no vale. */
  onPick: (date: string, time: string) => void;
};

/** Calendario del mes más las horas del día elegido. Lo usan la reserva y la administración. */
export function SlotPicker({ db, now, date, time, onPick }: Props) {
  const [start] = useState(() => nextFree(db, now)?.date ?? now.date);
  const day = date || start;
  const [month, setMonth] = useState(() => day.slice(0, 7));
  const first = now.date.slice(0, 7);
  const slots = daySlots(db, day, now).filter((s) => !isPast(day, s.time, now));
  const inMonth = monthGrid(month).filter((d) => d.startsWith(month));
  const monthHasRoom = inMonth.some((d) => freeCount(db, d, now) > 0);

  return (
    <div className={styles.root}>
    <div className={styles.picker}>
      <div className={styles.calendar}>
        <div className={styles.monthBar}>
          <button type="button" className="btn btn-line btn-icon" aria-label="Mes anterior" disabled={month <= first} onClick={() => setMonth(addMonths(month, -1))}>
            <Icon name="left" />
          </button>
          <p className={styles.month} aria-live="polite">{monthName(month)}</p>
          <button type="button" className="btn btn-line btn-icon" aria-label="Mes siguiente" disabled={month >= lastMonth(now)} onClick={() => setMonth(addMonths(month, 1))}>
            <Icon name="right" />
          </button>
        </div>
        <div className={styles.grid} role="group" aria-label="Días del mes">
          {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => (
            <span key={d} className={styles.weekday} aria-hidden="true">{d}</span>
          ))}
          {monthGrid(month).map((d) => {
            if (!d.startsWith(month)) return <span key={d} />;
            const free = freeCount(db, d, now);
            return (
              <button
                key={d}
                type="button"
                className={styles.day}
                disabled={!free}
                aria-pressed={d === day}
                aria-current={d === now.date ? 'date' : undefined}
                aria-label={`${longDate(d)}, ${free ? `${free} ${free === 1 ? 'hora libre' : 'horas libres'}` : 'sin horas'}`}
                onClick={() => d !== day && onPick(d, '')}
              >
                {Number(d.slice(8))}
              </button>
            );
          })}
        </div>
        <p className={styles.legend}>
          <span className={styles.keyFree}>Con horas</span>
          <span className={styles.keyNone}>Sin horas</span>
        </p>
        {!monthHasRoom && <p className="hint">No quedan horas en este mes. Revisa el siguiente.</p>}
      </div>

      <div className={styles.times}>
        <h3 aria-live="polite">{longDate(day)}</h3>
        {slots.length === 0 ? (
          <p className="empty">No hay horas este día. Elige otro en el calendario.</p>
        ) : (
          <ul className={styles.slots}>
            {slots.map((s) => {
              const free = s.state === 'disponible';
              const chosen = free && day === date && s.time === time;
              return (
                <li key={s.time}>
                  <button
                    type="button"
                    className={`${styles.slot} ${styles[s.state] ?? ''}`}
                    disabled={!free}
                    aria-pressed={chosen}
                    onClick={() => onPick(day, s.time)}
                  >
                    <strong>{s.time}</strong>
                    <span>{chosen ? 'Elegida' : LABELS[s.state]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
    </div>
  );
}
