import { addDays, fromMinutes, toMinutes, weekday } from './dates.ts';
import type { DB, Now, Slot } from './types.ts';

export const activeBooking = (db: DB, date: string, time: string) =>
  db.bookings.find((b) => b.date === date && b.time === time && b.status !== 'cancelada');

/** Horas configuradas para una fecha: la excepción manda sobre el horario habitual. */
export function configuredTimes(db: DB, date: string): string[] {
  const day = weekday(date);
  return db.overrides[date]?.slots ?? (db.settings.workDays.includes(day) ? db.settings.weekly[day] : []);
}

/** Las configuradas más las que tienen reserva, para que ninguna reserva quede invisible. */
export function dayTimes(db: DB, date: string): string[] {
  const booked = db.bookings.filter((b) => b.date === date && b.status !== 'cancelada').map((b) => b.time);
  return [...new Set([...configuredTimes(db, date), ...booked])].sort();
}

export const isPast = (date: string, time: string, now: Now) =>
  date < now.date || (date === now.date && time <= now.time);

export function daySlots(db: DB, date: string, now: Now): Slot[] {
  const override = db.overrides[date];
  return dayTimes(db, date).map((time) => {
    const booking = activeBooking(db, date, time);
    const state = booking
      ? 'reservado'
      : isPast(date, time, now)
        ? 'pasado'
        : override?.closed || override?.blocked?.includes(time)
          ? 'bloqueado'
          : 'disponible';
    return { time, state, booking };
  });
}

export const freeCount = (db: DB, date: string, now: Now) =>
  daySlots(db, date, now).filter((s) => s.state === 'disponible').length;

export function nextFree(db: DB, now: Now, days = 60): { date: string; time: string } | null {
  for (let i = 0; i < days; i++) {
    const date = addDays(now.date, i);
    const slot = daySlots(db, date, now).find((s) => s.state === 'disponible');
    if (slot) return { date, time: slot.time };
  }
  return null;
}

/** La hora existente que se cruza con un turno nuevo, si la hay. */
export const clash = (times: string[], time: string, duration: number) =>
  times.find((t) => Math.abs(toMinutes(t) - toMinutes(time)) < duration);

export function generateTimes(from: string, to: string, duration: number): string[] {
  const times: string[] = [];
  for (let m = toMinutes(from); m <= toMinutes(to); m += duration) times.push(fromMinutes(m));
  return times;
}
