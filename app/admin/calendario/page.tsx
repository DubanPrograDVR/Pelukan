'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { BookingDialog } from '@/components/admin/BookingDialog';
import { NewBookingDialog } from '@/components/admin/NewBookingDialog';
import { useNotice, WithData } from '@/components/admin/shared';
import { Icon } from '@/components/Icon';
import { removeTime, resetDay, saveTime, setWeeklyTimes, toggleDayClosed, toggleTimeBlock, type Result } from '@/lib/actions';
import { configuredTimes, daySlots } from '@/lib/availability';
import { addDays, addMonths, longDate, monthGrid, monthName, shortDate, startOfWeek, WEEK_ORDER, WEEKDAYS } from '@/lib/dates';
import { commit } from '@/lib/store';
import type { DB, Now, Slot } from '@/lib/types';
import styles from '../admin.module.css';

type View = 'dia' | 'semana' | 'mes';
const VIEWS: [View, string][] = [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']];
const STATE = { disponible: 'Disponible', reservado: 'Reservado', bloqueado: 'Bloqueado', pasado: 'Pasó' };

export default function Page() {
  return (
    <Suspense>
      <WithData>{(db, now) => <Agenda db={db} now={now} />}</WithData>
    </Suspense>
  );
}

function Agenda({ db, now }: { db: DB; now: Now }) {
  const params = useSearchParams();
  const fecha = params.get('fecha') ?? '';
  const date = /^\d{4}-(0\d|1[0-2])-([0-2]\d|3[01])$/.test(fecha) ? fecha : now.date;
  const view = VIEWS.find(([id]) => id === params.get('vista'))?.[0] ?? 'dia';

  const [openId, setOpenId] = useState('');
  const [adding, setAdding] = useState<{ date: string; time: string } | null>(null);
  const [notice, notify] = useNotice();

  // Vista y fecha viven en la URL: se puede enlazar y el botón atrás funciona.
  const show = (nextView: View, nextDate = date) => window.history.pushState(null, '', `?vista=${nextView}&fecha=${nextDate}`);
  const step = (n: number) =>
    show(view, view === 'dia' ? addDays(date, n) : view === 'semana' ? addDays(date, 7 * n) : `${addMonths(date.slice(0, 7), n)}-01`);

  const monday = startOfWeek(date);
  const title =
    view === 'dia' ? longDate(date) : view === 'semana' ? `${shortDate(monday)} al ${shortDate(addDays(monday, 6)).toLowerCase()}` : monthName(date.slice(0, 7));

  const openSlot = (day: string, slot: Slot) => {
    if (slot.booking) setOpenId(slot.booking.id);
    else if (slot.state === 'disponible') setAdding({ date: day, time: slot.time });
    else show('dia', day);
  };

  return (
    <div className={styles.stack}>
      <div className={styles.heading}>
        <h1>Calendario</h1>
        <div className="choices" role="group" aria-label="Formato del calendario">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" className="chip" aria-pressed={view === id} onClick={() => show(id)}>{label}</button>
          ))}
        </div>
      </div>

      <div className={styles.navigator}>
        <button type="button" className="btn btn-line btn-icon" aria-label="Anterior" onClick={() => step(-1)}><Icon name="left" /></button>
        <h2 aria-live="polite">{title}</h2>
        <button type="button" className="btn btn-line btn-icon" aria-label="Siguiente" onClick={() => step(1)}><Icon name="right" /></button>
        <button type="button" className="btn btn-line btn-sm" onClick={() => show(view, now.date)}>Hoy</button>
      </div>

      {view === 'dia' && <Day key={date} db={db} now={now} date={date} notify={notify} onOpen={setOpenId} onAdd={(time) => setAdding({ date, time })} />}

      {view === 'semana' && (
        <div className={styles.week}>
          {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((day) => {
            const slots = daySlots(db, day, now);
            return (
              <section key={day} data-today={day === now.date}>
                <button type="button" className={styles.weekDay} onClick={() => show('dia', day)}>{shortDate(day)}</button>
                {db.overrides[day]?.closed && <p className="badge badge-bloqueado">Día bloqueado</p>}
                <ul>
                  {slots.map((s) => (
                    <li key={s.time}>
                      <button
                        type="button"
                        className={`${styles.cell} ${styles[s.state]}`}
                        onClick={() => openSlot(day, s)}
                        aria-label={`${longDate(day)} ${s.time}, ${s.booking ? `reserva de ${s.booking.petName}` : STATE[s.state]}`}
                      >
                        <strong>{s.time}</strong>
                        <span>{s.booking?.petName ?? STATE[s.state]}</span>
                      </button>
                    </li>
                  ))}
                  {!slots.length && <li className="hint">Sin horas</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {view === 'mes' && (
        <>
          <div className={styles.month}>
            {WEEK_ORDER.map((d) => <span key={d} className={styles.monthHead} aria-hidden="true">{WEEKDAYS[d].slice(0, 2)}</span>)}
            {monthGrid(date.slice(0, 7)).map((day) => {
              if (!day.startsWith(date.slice(0, 7))) return <span key={day} />;
              const slots = daySlots(db, day, now);
              const booked = slots.filter((s) => s.booking).length;
              const free = slots.filter((s) => s.state === 'disponible').length;
              const closed = db.overrides[day]?.closed;
              return (
                <button
                  key={day}
                  type="button"
                  className={styles.monthDay}
                  data-today={day === now.date}
                  data-past={day < now.date}
                  data-closed={!!closed}
                  aria-label={`${longDate(day)}: ${booked} reservadas, ${free} libres${closed ? ', día bloqueado' : ''}`}
                  onClick={() => show('dia', day)}
                >
                  <strong>{Number(day.slice(8))}</strong>
                  {booked > 0 && <span className={styles.countBooked}>{booked}</span>}
                  {free > 0 && <span className={styles.countFree}>{free}</span>}
                  {closed && <Icon name="lock" size={14} />}
                </button>
              );
            })}
          </div>
          <p className={styles.legend}>
            <span className={styles.countBooked}>n</span> reservadas
            <span className={styles.countFree}>n</span> libres
            <Icon name="lock" size={14} /> bloqueado
          </p>
        </>
      )}

      {openId && <BookingDialog db={db} now={now} id={openId} onClose={() => setOpenId('')} />}
      {adding && <NewBookingDialog db={db} now={now} {...adding} onClose={() => setAdding(null)} onSaved={notify} />}
      {notice}
    </div>
  );
}

type DayProps = { db: DB; now: Now; date: string; notify: (text: string) => void; onOpen: (id: string) => void; onAdd: (time: string) => void };

function Day({ db, now, date, notify, onOpen, onAdd }: DayProps) {
  const [newTime, setNewTime] = useState('');
  const [editing, setEditing] = useState({ from: '', to: '' });
  const [copyTo, setCopyTo] = useState<number[]>([]);
  const slots = daySlots(db, date, now);
  const override = db.overrides[date];
  const past = date < now.date;

  const run = (change: (data: DB) => Result, done: string) => {
    const problem = commit(change);
    notify(problem ?? done);
    return !problem;
  };

  return (
    <div className={styles.columns}>
      <section className={styles.block}>
        {override?.closed && (
          <p className="alert">Día bloqueado: no se ofrece a clientes. Las reservas que ya existían se conservan.</p>
        )}
        {slots.length ? (
          <ul className={styles.slots}>
            {slots.map((s) => (
              <li key={s.time}>
                {editing.from === s.time ? (
                  <form
                    className={styles.inline}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (run((data) => saveTime(data, date, editing.to, s.time), 'Hora actualizada.')) setEditing({ from: '', to: '' });
                    }}
                  >
                    <input type="time" className="input" aria-label={`Nueva hora para el turno de las ${s.time}`} required autoFocus value={editing.to} onChange={(e) => setEditing({ from: s.time, to: e.target.value })} />
                    <button type="submit" className="btn btn-sm">Guardar</button>
                    <button type="button" className="btn btn-line btn-sm" onClick={() => setEditing({ from: '', to: '' })}>Cancelar</button>
                  </form>
                ) : (
                  <>
                    <strong className={styles.time}>{s.time}</strong>
                    <span className={styles.state}>
                      <span className={`badge badge-${s.state}`}>{STATE[s.state]}</span>
                      {s.booking && <span>{s.booking.petName} · {s.booking.ownerName}</span>}
                    </span>
                    <span className={styles.slotActions}>
                      {s.booking && <button type="button" className="btn btn-sm" onClick={() => onOpen(s.booking!.id)}>Ver reserva</button>}
                      {!s.booking && s.state !== 'pasado' && (
                        <>
                          {s.state === 'disponible' && <button type="button" className="btn btn-sm" onClick={() => onAdd(s.time)}>Anotar</button>}
                          {!override?.closed && (
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              onClick={() => run((data) => toggleTimeBlock(data, date, s.time), s.state === 'bloqueado' ? `${s.time} disponible.` : `${s.time} bloqueada.`)}
                            >
                              <Icon name={s.state === 'bloqueado' ? 'unlock' : 'lock'} size={16} />
                              {s.state === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}
                            </button>
                          )}
                          <button type="button" className="btn btn-line btn-icon" aria-label={`Modificar ${s.time}`} onClick={() => setEditing({ from: s.time, to: s.time })}><Icon name="edit" size={18} /></button>
                          <button type="button" className="btn btn-danger btn-icon" aria-label={`Eliminar ${s.time}`} onClick={() => run((data) => removeTime(data, date, s.time), `${s.time} eliminada.`)}><Icon name="trash" size={18} /></button>
                        </>
                      )}
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Este día no tiene horas. Agrega una o revisa los días de atención en Horarios.</p>
        )}
      </section>

      {!past && (
        <div className={styles.stack}>
          <section className={styles.panel}>
            <h3>Agregar una hora</h3>
            <form
              className={styles.inline}
              onSubmit={(e) => {
                e.preventDefault();
                if (run((data) => saveTime(data, date, newTime), `${newTime} agregada.`)) setNewTime('');
              }}
            >
              <input type="time" className="input" aria-label="Hora nueva" required value={newTime} onChange={(e) => setNewTime(e.target.value)} />
              <button type="submit" className="btn"><Icon name="plus" /> Agregar</button>
            </form>
          </section>

          <section className={styles.panel}>
            <h3>Este día</h3>
            <button type="button" className={`btn ${override?.closed ? '' : 'btn-danger'}`} onClick={() => run((data) => toggleDayClosed(data, date), override?.closed ? 'Día reabierto.' : 'Día bloqueado.')}>
              <Icon name={override?.closed ? 'unlock' : 'lock'} /> {override?.closed ? 'Reabrir el día' : 'Bloquear el día completo'}
            </button>
            {override && (
              <button type="button" className="btn btn-line" onClick={() => run((data) => resetDay(data, date), 'Día vuelto al horario habitual.')}>
                Volver al horario habitual
              </button>
            )}
          </section>

          {configuredTimes(db, date).length > 0 && (
            <section className={styles.panel}>
              <h3>Repetir estas horas cada semana</h3>
              <p className="hint">Reemplaza el horario habitual de los días que elijas.</p>
              <div className="choices" role="group" aria-label="Días de la semana">
                {WEEK_ORDER.map((d) => (
                  <button key={d} type="button" className="chip" aria-pressed={copyTo.includes(d)} aria-label={WEEKDAYS[d]} onClick={() => setCopyTo(copyTo.includes(d) ? copyTo.filter((x) => x !== d) : [...copyTo, d])}>
                    {WEEKDAYS[d].slice(0, 2)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-line"
                disabled={!copyTo.length}
                onClick={() => run((data) => setWeeklyTimes(data, copyTo, configuredTimes(data, date)), 'Horario habitual actualizado.') && setCopyTo([])}
              >
                Repetir
              </button>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
