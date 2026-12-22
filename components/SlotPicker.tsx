'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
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

/**
 * Calendario del mes con las horas del día elegido abiertas debajo de su semana: en el celular
 * aparecen donde se tocó, no al final. Si hay ancho, van al costado. Lo usan la reserva y el panel.
 */
export function SlotPicker({ db, now, date, time, onPick }: Props) {
  const [start] = useState(() => nextFree(db, now)?.date ?? now.date);
  const day = date || start;
  const [month, setMonth] = useState(() => day.slice(0, 7));
  const panel = useRef<HTMLDivElement>(null);
  const first = now.date.slice(0, 7);
  const slots = daySlots(db, day, now).filter((s) => !isPast(day, s.time, now));
  const grid = monthGrid(month);
  // Las semanas que ya pasaron solo empujarían hacia abajo lo que sirve.
  const weeks = Array.from({ length: grid.length / 7 }, (_, i) => grid.slice(i * 7, i * 7 + 7)).filter((w) => w[6] >= now.date);
  const monthHasRoom = grid.some((d) => d.startsWith(month) && freeCount(db, d, now) > 0);

  const pick = (d: string, t: string) => {
    onPick(d, t);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest' }));
  };

  // En pantallas bajas o con letra grande las horas pueden quedar más abajo: se avisa hasta que se ven.
  const [below, setBelow] = useState(false);
  const firstFree = () => panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)');
  const goToHours = () => {
    firstFree()?.focus({ preventScroll: true });
    firstFree()?.scrollIntoView({ block: 'center' });
  };
  useEffect(() => {
    const target = firstFree();
    if (!target || time) return;
    const observer = new IntersectionObserver(([entry]) => {
      const seen = entry.intersectionRatio > 0.9;
      setBelow(!seen && entry.boundingClientRect.top > 0);
      if (seen) observer.disconnect();
    }, { threshold: 0.95 });
    observer.observe(target);
    return () => {
      observer.disconnect();
      setBelow(false);
    };
  }, [day, month, time]);

  const times = (
    <div key={`horas-${day}`} ref={panel} className={styles.times} style={{ '--col': weeks.flat().indexOf(day) % 7 } as CSSProperties}>
      <h3>Horas del {longDate(day).toLowerCase()}</h3>
      {slots.length === 0 ? (
        <p>No quedan horas este día. Elige otro.</p>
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
                  onClick={() => pick(day, s.time)}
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
  );

  return (
    <div className={styles.root}>
      <div className={styles.picker} style={{ '--rows': weeks.length + 3 } as CSSProperties}>
        <div className={styles.monthBar}>
          <button type="button" className="btn btn-line btn-icon" aria-label="Mes anterior" disabled={month <= first} onClick={() => setMonth(addMonths(month, -1))}>
            <Icon name="left" />
          </button>
          <p className={styles.month} aria-live="polite">{monthName(month)}</p>
          <button type="button" className="btn btn-line btn-icon" aria-label="Mes siguiente" disabled={month >= lastMonth(now)} onClick={() => setMonth(addMonths(month, 1))}>
            <Icon name="right" />
          </button>
        </div>
        {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d, i) => (
          <span key={d} className={styles.weekday} style={{ gridColumn: i + 1 }} aria-hidden="true">{d}</span>
        ))}
        {weeks.flatMap((week) => [
          ...week.map((d, i) => {
            if (!d.startsWith(month)) return <span key={d} style={{ gridColumn: i + 1 }} />;
            const free = freeCount(db, d, now);
            return (
              <button
                key={d}
                type="button"
                className={styles.day}
                style={{ gridColumn: i + 1 }}
                disabled={!free}
                aria-pressed={d === day}
                aria-current={d === now.date ? 'date' : undefined}
                aria-label={`${longDate(d)}, ${free ? `${free} ${free === 1 ? 'hora libre' : 'horas libres'}` : 'sin horas'}`}
                onClick={() => d !== day && pick(d, '')}
              >
                {Number(d.slice(8))}
              </button>
            );
          }),
          day.startsWith(month) && week.includes(day) && times,
        ])}
        <div className={styles.foot}>
          {!monthHasRoom ? (
            <p className="hint">No quedan horas en este mes. Revisa el siguiente.</p>
          ) : (
            !day.startsWith(month) && <p className="hint">Toca un día con color para ver sus horas.</p>
          )}
          <p className={styles.legend}>
            <span className={styles.keyFree}>Con horas</span>
            <span className={styles.keyNone}>Sin horas</span>
          </p>
        </div>
      </div>
      {below && (
        <div className={styles.hint}>
          <button type="button" onClick={goToHours}>
            Baja para ver las horas <Icon name="down" />
          </button>
        </div>
      )}
    </div>
  );
}
