// Cambios sobre los datos, como funciones puras: reciben la base y devuelven
// una nueva, o el motivo (en palabras para la persona) por el que no se puede.
import { activeBooking, clash, configuredTimes, dayTimes, daySlots } from './availability.ts';
import type { BookingStatus, ClientData, DayOverride, DB, NewBooking, Now } from './types.ts';

export type Result = { db: DB } | { error: string };
export type ClientErrors = Partial<Record<keyof ClientData, string>>;

export function validateClient(data: ClientData): ClientErrors {
  const errors: ClientErrors = {};
  if (data.ownerName.trim().length < 2) errors.ownerName = 'Escribe el nombre.';
  if (!/^\d{8}$/.test(data.phone)) errors.phone = 'Faltan dígitos: son 8 números después del +56 9.';
  if (!data.petName.trim()) errors.petName = 'Escribe el nombre del perro.';
  if (!data.size) errors.size = 'Elige el tamaño que más se acerque.';
  return errors;
}

const isFree = (db: DB, date: string, time: string, now: Now) =>
  daySlots(db, date, now).some((s) => s.time === time && s.state === 'disponible');

export function createBooking(db: DB, input: NewBooking, now: Now, id: string): Result {
  if (Object.keys(validateClient(input)).length) return { error: 'Revisa los datos antes de confirmar.' };
  if (!isFree(db, input.date, input.time, now)) return { error: `Las ${input.time} ya no están disponibles.` };
  const booking = {
    ...input,
    ownerName: input.ownerName.trim(),
    petName: input.petName.trim(),
    breed: input.breed.trim(),
    notes: input.notes.trim(),
    id,
    status: 'pendiente' as const,
    createdAt: `${now.date} ${now.time}`,
  };
  return { db: { ...db, bookings: [...db.bookings, booking] } };
}

export const NEXT_STATUS: Record<BookingStatus, BookingStatus[]> = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['finalizada', 'cancelada'],
  finalizada: [],
  cancelada: [],
};

export function setStatus(db: DB, id: string, status: BookingStatus): Result {
  const current = db.bookings.find((b) => b.id === id);
  if (!current || !NEXT_STATUS[current.status].includes(status)) return { error: 'Esa reserva ya cambió de estado.' };
  return { db: { ...db, bookings: db.bookings.map((b) => (b.id === id ? { ...b, status } : b)) } };
}

export function reschedule(db: DB, id: string, date: string, time: string, now: Now): Result {
  const current = db.bookings.find((b) => b.id === id);
  if (!current || !NEXT_STATUS[current.status].length) return { error: 'Esa reserva ya no se puede mover.' };
  if (!isFree(db, date, time, now)) return { error: `Las ${time} ya no están disponibles.` };
  return { db: { ...db, bookings: db.bookings.map((b) => (b.id === id ? { ...b, date, time } : b)) } };
}

const patchDay = (db: DB, date: string, patch: DayOverride): DB => ({
  ...db,
  overrides: { ...db.overrides, [date]: { ...db.overrides[date], ...patch } },
});

const booked = (time: string) => `Las ${time} tienen una reserva. Cancélala o reprográmala primero.`;

/** Agrega una hora a una fecha, o mueve `replaces` a la hora nueva. */
export function saveTime(db: DB, date: string, time: string, replaces?: string): Result {
  if (!/^\d{2}:\d{2}$/.test(time)) return { error: 'Elige una hora.' };
  if (time === replaces) return { db };
  if (replaces && activeBooking(db, date, replaces)) return { error: booked(replaces) };
  const others = dayTimes(db, date).filter((t) => t !== replaces);
  const overlap = clash(others, time, db.settings.duration);
  if (overlap) return { error: `Se cruza con el turno de las ${overlap} (duran ${db.settings.duration} min).` };
  const slots = [...configuredTimes(db, date).filter((t) => t !== replaces), time].sort();
  return { db: patchDay(db, date, { slots }) };
}

export function removeTime(db: DB, date: string, time: string): Result {
  if (activeBooking(db, date, time)) return { error: booked(time) };
  return { db: patchDay(db, date, { slots: configuredTimes(db, date).filter((t) => t !== time) }) };
}

export function toggleTimeBlock(db: DB, date: string, time: string): Result {
  if (activeBooking(db, date, time)) return { error: booked(time) };
  const blocked = db.overrides[date]?.blocked ?? [];
  return {
    db: patchDay(db, date, {
      blocked: blocked.includes(time) ? blocked.filter((t) => t !== time) : [...blocked, time],
    }),
  };
}

/** Bloquea o reabre un día completo. Las reservas que tenga se conservan. */
export const toggleDayClosed = (db: DB, date: string): Result => ({
  db: patchDay(db, date, { closed: !db.overrides[date]?.closed }),
});

export function resetDay(db: DB, date: string): Result {
  const overrides = { ...db.overrides };
  delete overrides[date];
  return { db: { ...db, overrides } };
}

export const toggleWorkDay = (db: DB, day: number): Result => {
  const { workDays } = db.settings;
  const next = workDays.includes(day) ? workDays.filter((d) => d !== day) : [...workDays, day];
  return { db: { ...db, settings: { ...db.settings, workDays: next } } };
};

export const setDuration = (db: DB, duration: number): Result => ({
  db: { ...db, settings: { ...db.settings, duration } },
});

/** Reemplaza las horas habituales de uno o varios días y los deja como días de atención. */
export function setWeeklyTimes(db: DB, days: number[], times: string[]): Result {
  const weekly = db.settings.weekly.map((current, day) => (days.includes(day) ? [...times].sort() : current));
  const workDays = [...new Set([...db.settings.workDays, ...(times.length ? days : [])])];
  return { db: { ...db, settings: { ...db.settings, weekly, workDays } } };
}

export function addWeeklyTime(db: DB, day: number, time: string): Result {
  if (!/^\d{2}:\d{2}$/.test(time)) return { error: 'Elige una hora.' };
  const overlap = clash(db.settings.weekly[day], time, db.settings.duration);
  if (overlap) return { error: `Se cruza con el turno de las ${overlap} (duran ${db.settings.duration} min).` };
  return setWeeklyTimes(db, [day], [...db.settings.weekly[day], time]);
}
