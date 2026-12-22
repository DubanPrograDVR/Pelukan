// Reglas del negocio, como funciones puras: reciben los datos y devuelven la fila que
// cambia, o el motivo (en palabras para la persona) por el que no se puede.
// Sirven igual en el navegador que en un servidor; leer y escribir es cosa de store.ts.
import { activeOn, configuredTimes, crosses, isFree, isOffered, isPast } from './availability.ts';
import { serviceName, sizeName } from './content.ts';
import { isTime } from './dates.ts';
import type { Booking, BookingStatus, ClientData, DayOverride, DB, NewBooking, Now, Settings } from './types.ts';

/** Una fila de una de las tres tablas. `override: null` borra la excepción de esa fecha. */
export type Change = { booking: Booking } | { date: string; override: DayOverride | null } | { settings: Settings };
export type Result = Change | { error: string };
export type ClientErrors = Partial<Record<keyof ClientData, string>>;

export function apply(db: DB, change: Change): DB {
  if ('booking' in change) return { ...db, bookings: [...without(db, change.booking.id).bookings, change.booking] };
  if ('settings' in change) return { ...db, settings: change.settings };
  const { [change.date]: _, ...overrides } = db.overrides;
  return { ...db, overrides: change.override ? { ...overrides, [change.date]: change.override } : overrides };
}

/** Los datos como si esa reserva no estuviera: así puede moverse a una hora que hoy ocupa ella misma. */
export const without = (db: DB, id: string): DB => ({ ...db, bookings: db.bookings.filter((b) => b.id !== id) });

/**
 * Deja los 8 dígitos si escriben el número completo (+56 9…, 569…, 9…). Mientras falten
 * dígitos no toca nada: a medio escribir no se sabe si «569» es el prefijo o el número.
 */
export const localPhone = (value: string) =>
  value.replace(/\D/g, '').replace(/^(?:(?:00)?56)?9(?=\d{8}$)/, '').slice(0, 13);

export function validateClient(data: ClientData): ClientErrors {
  const errors: ClientErrors = {};
  if (data.ownerName.trim().length < 2) errors.ownerName = 'Escribe el nombre.';
  if (!/^\d{8}$/.test(data.phone)) errors.phone = 'Revisa el teléfono: son 8 números después del +56 9.';
  if (!data.petName.trim()) errors.petName = 'Escribe el nombre del perro.';
  if (!sizeName(data.size)) errors.size = 'Elige el tamaño que más se acerque.';
  return errors;
}

const taken = (time: string) => `Las ${time} ya no están disponibles.`;

/** La web entra «pendiente»; lo que anota la encargada, «confirmada». */
export function createBooking(db: DB, input: NewBooking, now: Now, id: string, status: 'pendiente' | 'confirmada'): Result {
  if (!serviceName(input.serviceId) || Object.keys(validateClient(input)).length) {
    return { error: 'Revisa los datos antes de guardar.' };
  }
  const offered = status === 'confirmada' || isOffered(input.date, now);
  if (!offered || !isFree(db, input.date, input.time, now)) return { error: taken(input.time) };
  return {
    booking: {
      ...input,
      ownerName: input.ownerName.trim(),
      petName: input.petName.trim(),
      breed: input.breed.trim(),
      notes: input.notes.trim(),
      id,
      status,
      duration: db.settings.duration,
      createdAt: `${now.date} ${now.time}`,
    },
  };
}

const NEXT_STATUS: Record<BookingStatus, BookingStatus[]> = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['finalizada', 'cancelada'],
  finalizada: [],
  cancelada: [],
};

/** Los estados a los que puede pasar ahora. No se da por finalizada una atención que no ha empezado. */
export const nextStatus = (b: Booking, now: Now) =>
  NEXT_STATUS[b.status].filter((s) => s !== 'finalizada' || isPast(b.date, b.time, now));

export function setStatus(db: DB, id: string, status: BookingStatus, now: Now): Result {
  const booking = db.bookings.find((b) => b.id === id);
  if (booking?.status === status) return { booking }; // Repetir el toque no es un error.
  if (!booking || !nextStatus(booking, now).includes(status)) return { error: 'Esa reserva ya no permite ese cambio.' };
  return { booking: { ...booking, status } };
}

export function reschedule(db: DB, id: string, date: string, time: string, now: Now): Result {
  const booking = db.bookings.find((b) => b.id === id);
  if (!booking || !NEXT_STATUS[booking.status].length) return { error: 'Esa reserva ya no se puede mover.' };
  if (!isFree(without(db, id), date, time, now)) return { error: taken(time) };
  return { booking: { ...booking, date, time, duration: db.settings.duration } };
}

const changeDay = (db: DB, date: string, patch: DayOverride): Change => ({ date, override: { ...db.overrides[date], ...patch } });

const hasBooking = (db: DB, date: string, time: string) => activeOn(db, date).some((b) => b.time === time);
const booked = (time: string) => `Las ${time} tienen una reserva. Cancélala o reprográmala primero.`;

const clash = (turns: { time: string; duration: number }[], time: string, duration: number) => {
  const other = turns.find((t) => crosses(t, { time, duration }));
  return other && `Se cruza con el turno de las ${other.time}, que dura ${other.duration} min.`;
};

/** Agrega una hora a una fecha (siempre libre), o cambia `replaces` por la nueva conservando su bloqueo. */
export function saveTime(db: DB, date: string, time: string, replaces?: string): Result {
  if (!isTime(time)) return { error: 'Elige una hora.' };
  if (time === replaces) return { date, override: db.overrides[date] ?? null };
  if (replaces && hasBooking(db, date, replaces)) return { error: booked(replaces) };
  const { duration } = db.settings;
  const slots = configuredTimes(db, date).filter((t) => t !== replaces);
  const error = clash([...activeOn(db, date), ...slots.map((t) => ({ time: t, duration }))], time, duration);
  if (error) return { error };
  const blocked = db.overrides[date]?.blocked ?? [];
  return changeDay(db, date, {
    slots: [...slots, time].sort(),
    blocked: blocked.filter((t) => t !== time).map((t) => (t === replaces ? time : t)),
  });
}

export function removeTime(db: DB, date: string, time: string): Result {
  if (hasBooking(db, date, time)) return { error: booked(time) };
  return changeDay(db, date, { slots: configuredTimes(db, date).filter((t) => t !== time) });
}

export function setTimeBlocked(db: DB, date: string, time: string, blocked: boolean): Result {
  if (hasBooking(db, date, time)) return { error: booked(time) };
  const others = (db.overrides[date]?.blocked ?? []).filter((t) => t !== time);
  return changeDay(db, date, { blocked: blocked ? [...others, time] : others });
}

/** Bloquea o reabre un día completo. Las reservas que tenga se conservan. */
export const setDayClosed = (db: DB, date: string, closed: boolean): Result => changeDay(db, date, { closed });

const changeSettings = (db: DB, patch: Partial<Settings>): Change => ({ settings: { ...db.settings, ...patch } });

export function setWorkDay(db: DB, day: number, open: boolean): Result {
  const others = db.settings.workDays.filter((d) => d !== day);
  return changeSettings(db, { workDays: open ? [...others, day] : others });
}

export const DURATIONS = [30, 45, 60, 75, 90, 120];

export const setDuration = (db: DB, duration: number): Result =>
  DURATIONS.includes(duration) ? changeSettings(db, { duration }) : { error: 'Elige una duración de la lista.' };

/** Reemplaza las horas habituales de uno o varios días y los deja como días de atención. */
export const setWeeklyTimes = (db: DB, days: number[], times: string[]): Result =>
  changeSettings(db, {
    weekly: db.settings.weekly.map((current, day) => (days.includes(day) ? [...times].sort() : current)),
    workDays: [...new Set([...db.settings.workDays, ...(times.length ? days : [])])],
  });

export function addWeeklyTime(db: DB, day: number, time: string): Result {
  if (!isTime(time)) return { error: 'Elige una hora.' };
  const { duration, weekly } = db.settings;
  const error = clash(weekly[day].map((t) => ({ time: t, duration })), time, duration);
  return error ? { error } : setWeeklyTimes(db, [day], [...weekly[day], time]);
}

export const removeWeeklyTime = (db: DB, day: number, time: string): Result =>
  setWeeklyTimes(db, [day], db.settings.weekly[day].filter((t) => t !== time));
