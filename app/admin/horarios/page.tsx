'use client';

import { useState } from 'react';
import { useNotice, WithData } from '@/components/admin/shared';
import { Icon } from '@/components/Icon';
import { addWeeklyTime, setDuration, setWeeklyTimes, toggleWorkDay, type Result } from '@/lib/actions';
import { generateTimes } from '@/lib/availability';
import { WEEK_ORDER, WEEKDAYS } from '@/lib/dates';
import { commit } from '@/lib/store';
import type { DB } from '@/lib/types';
import styles from '../admin.module.css';

const DURATIONS = [30, 45, 60, 75, 90, 120];

export default function Page() {
  return <WithData>{(db) => <Schedule db={db} />}</WithData>;
}

function DayPicker({ label, selected, onToggle }: { label: string; selected: number[]; onToggle: (day: number) => void }) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {WEEK_ORDER.map((d) => (
        <button key={d} type="button" className="chip" aria-pressed={selected.includes(d)} aria-label={WEEKDAYS[d]} onClick={() => onToggle(d)}>
          {WEEKDAYS[d].slice(0, 2)}
        </button>
      ))}
    </div>
  );
}

function Schedule({ db }: { db: DB }) {
  const { workDays, weekly, duration } = db.settings;
  const [from, setFrom] = useState('09:00');
  const [to, setTo] = useState('18:00');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [notice, notify] = useNotice();

  const run = (change: (data: DB) => Result, done: string) => {
    const problem = commit(change);
    notify(problem ?? done);
    return !problem;
  };
  const preview = from && to ? generateTimes(from, to, duration) : [];

  return (
    <div className={styles.stack}>
      <div className={styles.heading}>
        <h1>Horario habitual</h1>
      </div>
      <p className="hint">Se repite todas las semanas y los clientes lo ven al instante. Las fechas que cambiaste en el calendario mantienen lo suyo.</p>

      <div className={styles.columns}>
        <div className={styles.stack}>
          <section className={styles.panel}>
            <h2>Días de atención</h2>
            <DayPicker label="Días de atención" selected={workDays} onToggle={(d) => run((data) => toggleWorkDay(data, d), `${WEEKDAYS[d]} actualizado.`)} />
          </section>

          {WEEK_ORDER.filter((d) => workDays.includes(d)).map((d) => (
            <WeekDay key={d} day={d} times={weekly[d]} run={run} />
          ))}
          {!workDays.length && <p className="empty">No hay días de atención: los clientes no pueden reservar. Activa al menos uno.</p>}
        </div>

        <div className={styles.stack}>
          <section className={styles.panel}>
            <h2>Duración de cada turno</h2>
            <select className="input" aria-label="Duración de cada turno" value={duration} onChange={(e) => run((data) => setDuration(data, Number(e.target.value)), 'Duración actualizada.')}>
              {DURATIONS.map((m) => <option key={m} value={m}>{m} minutos</option>)}
            </select>
            <p className="hint">No mueve las horas ya creadas. Si la cambias, vuelve a crear las horas abajo.</p>
          </section>

          <form
            className={styles.panel}
            onSubmit={(e) => {
              e.preventDefault();
              if (!days.length) return notify('Elige al menos un día.');
              if (!preview.length) return notify('La primera hora debe ser anterior a la última.');
              run((data) => setWeeklyTimes(data, days, preview), 'Horas creadas.');
            }}
          >
            <h2>Crear horas en varios días</h2>
            <div className={styles.range}>
              <label className="field">
                <span className="label">Primera hora</span>
                <input type="time" className="input" required value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label className="field">
                <span className="label">Última hora</span>
                <input type="time" className="input" required value={to} onChange={(e) => setTo(e.target.value)} />
              </label>
            </div>
            <DayPicker label="Aplicar a" selected={days} onToggle={(d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])} />
            <p className="hint">{preview.length ? `Quedarían: ${preview.join(', ')}.` : 'Ese rango no produce horas.'} Reemplaza las de los días elegidos.</p>
            <button type="submit" className="btn">Crear horas</button>
          </form>
        </div>
      </div>
      {notice}
    </div>
  );
}

function WeekDay({ day, times, run }: { day: number; times: string[]; run: (change: (data: DB) => Result, done: string) => boolean }) {
  const [time, setTime] = useState('');
  const [copy, setCopy] = useState<number[]>([]);
  const name = WEEKDAYS[day];

  return (
    <section className={styles.panel}>
      <h2>{name}</h2>
      {times.length ? (
        <ul className="choices">
          {times.map((t) => (
            <li key={t}>
              <button type="button" className="chip" aria-label={`Quitar las ${t} del ${name}`} onClick={() => run((data) => setWeeklyTimes(data, [day], data.settings.weekly[day].filter((x) => x !== t)), `${t} quitada.`)}>
                {t} <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">Sin horas todavía.</p>
      )}
      <form
        className={styles.inline}
        onSubmit={(e) => {
          e.preventDefault();
          if (run((data) => addWeeklyTime(data, day, time), `${time} agregada.`)) setTime('');
        }}
      >
        <input type="time" className="input" required aria-label={`Hora nueva del ${name}`} value={time} onChange={(e) => setTime(e.target.value)} />
        <button type="submit" className="btn btn-sm"><Icon name="plus" size={16} /> Agregar</button>
      </form>
      {times.length > 0 && (
        <details>
          <summary>Copiar el {name.toLowerCase()} a otros días</summary>
          <div className={styles.copy}>
            <DayPicker label={`Copiar el ${name} a`} selected={copy} onToggle={(d) => d !== day && setCopy(copy.includes(d) ? copy.filter((x) => x !== d) : [...copy, d])} />
            <button type="button" className="btn btn-line btn-sm" disabled={!copy.length} onClick={() => run((data) => setWeeklyTimes(data, copy, data.settings.weekly[day]), 'Horario copiado.') && setCopy([])}>
              Copiar
            </button>
          </div>
        </details>
      )}
    </section>
  );
}
