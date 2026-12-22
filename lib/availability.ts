import { addDays, addMonths, fromMinutes, isDate, toMinutes, weekday } from './dates.ts';
import type { Agenda, Now, Slot, Taken } from './types.ts';

type Turn = { time: string; duration: number };

/** Dos turnos se cruzan cuando uno empieza antes de que termine el otro. */
export const crosses = (a: Turn, b: Turn) =>
  toMinutes(a.time) < toMinutes(b.time) + b.duration && toMinutes(b.time) < toMinutes(a.time) + a.duration;

/** Las reservas que ocupan su hora ese día: todas menos las canceladas. */
export const activeOn = <B extends Taken>(db: Agenda<B>, date: string) =>
  db.bookings.filter((b) => b.date === date && b.status !== 'cancelada');

/** Horas configuradas para una fecha: la excepción manda sobre el horario habitual. */
export function configuredTimes(db: Agenda, date: string): string[] {
  const day = weekday(date);
  return db.overrides[date]?.slots ?? (db.settings.workDays.includes(day) ? db.settings.weekly[day] : []);
}

export const isPast = (date: string, time: string, now: Now) =>
  date < now.date || (date === now.date && time <= now.time);

/**
 * El estado de cada hora no se guarda, se calcula aquí. Junta las configuradas con
 * las que tienen reserva, para que ninguna reserva quede invisible.
 */
export function daySlots<B extends Taken>(db: Agenda<B>, date: string, now: Now): Slot<B>[] {
  const { duration } = db.settings;
  const override = db.overrides[date];
  const booked = activeOn(db, date);
  const times = [...new Set([...configuredTimes(db, date), ...booked.map((b) => b.time)])].sort();
  return times.map((time) => {
    const booking = booked.find((b) => b.time === time);
    const state = booking
      ? 'reservado'
      : isPast(date, time, now)
        ? 'pasado'
        : override?.closed || override?.blocked?.includes(time)
          ? 'bloqueado'
          : booked.some((b) => crosses(b, { time, duration }))
            ? 'cruzado'
            : 'disponible';
    return { time, state, booking };
  });
}

export const freeCount = (db: Agenda, date: string, now: Now) =>
  daySlots(db, date, now).filter((s) => s.state === 'disponible').length;

export const isFree = (db: Agenda, date: string, time: string, now: Now) =>
  isDate(date) && daySlots(db, date, now).some((s) => s.time === time && s.state === 'disponible');

/** Hasta dónde ofrece horas la web: el mes en curso y los tres siguientes. El panel puede anotar más lejos. */
export const lastMonth = (now: Now) => addMonths(now.date.slice(0, 7), 3);
export const isOffered = (date: string, now: Now) => isDate(date) && date.slice(0, 7) <= lastMonth(now);

export function nextFree(db: Agenda, now: Now): { date: string; time: string } | null {
  for (let date = now.date; isOffered(date, now); date = addDays(date, 1)) {
    const slot = daySlots(db, date, now).find((s) => s.state === 'disponible');
    if (slot) return { date, time: slot.time };
  }
  return null;
}

export function generateTimes(from: string, to: string, duration: number): string[] {
  const times: string[] = [];
  for (let m = toMinutes(from); m <= toMinutes(to); m += duration) times.push(fromMinutes(m));
  return times;
}
