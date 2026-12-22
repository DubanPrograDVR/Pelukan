'use client';

// Único archivo que sabe dónde viven los datos. Las pantallas leen con `useAgenda`
// (sitio público) o `useDB` (panel) y escriben con las operaciones de abajo: para pasar
// a una base real se cambia esto y nada más. Ver specs/08-datos.md.
import { useMemo, useSyncExternalStore } from 'react';
import * as rules from './actions.ts';
import { nowInChile } from './dates.ts';
import { seed } from './seed.ts';
import type { Agenda, BookingStatus, DB, NewBooking, Now } from './types.ts';

const KEY = 'pelukan:v2';
const listeners = new Set<() => void>();
let cache: DB | null = null;
let raw: string | null = null;

function write(db: DB) {
  const next = JSON.stringify(db);
  localStorage.setItem(KEY, next);
  raw = next;
  cache = db;
}

const usable = ({ settings, overrides, bookings }: DB) =>
  settings?.duration > 0 && Array.isArray(settings.workDays) && settings.weekly?.length === 7 && !!overrides && Array.isArray(bookings);

/** Devuelve la misma referencia mientras lo guardado no cambie. */
function read(): DB {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    // Almacenamiento bloqueado: se trabaja en memoria.
  }
  if (cache && stored === raw) return cache;
  if (stored) {
    try {
      const db = JSON.parse(stored) as DB;
      if (usable(db)) {
        raw = stored;
        return (cache = db);
      }
    } catch {
      // Datos dañados: se vuelve a los de ejemplo.
    }
  }
  const db = seed(nowInChile());
  try {
    write(db);
  } catch {
    raw = stored;
    cache = db;
  }
  return db;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener); // cambios hechos en otra pestaña
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Todo, con los datos de los clientes: solo para el panel. `null` mientras carga. */
export const useDB = () => useSyncExternalStore(subscribe, read, () => null);

/** Horarios y horas ocupadas, sin datos de nadie: lo que puede ver el sitio público. */
export const useAgenda: () => Agenda | null = useDB;

/**
 * Leer, decidir y escribir sin que otra pestaña se meta en medio: el lugar de la transacción.
 * El candado existe solo en https o localhost; sin él se guarda igual, sin esa garantía.
 */
async function transact(next: (db: DB, now: Now) => DB | { error: string }): Promise<string | null> {
  const save = () => {
    const db = next(read(), nowInChile());
    if ('error' in db) return db.error;
    write(db);
    listeners.forEach((listener) => listener());
    return null;
  };
  try {
    return await (navigator.locks ? navigator.locks.request(KEY, save) : save());
  } catch (cause) {
    console.error(cause);
    return 'No pudimos guardar en este navegador. Revisa que no esté en modo privado o sin espacio.';
  }
}

const run = (rule: (db: DB, now: Now) => rules.Result) =>
  transact((db, now) => {
    const result = rule(db, now);
    return 'error' in result ? result : rules.apply(db, result);
  });

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Operaciones. Todas responden `null` si resultó, o el motivo para mostrar.

/** La única que puede llamar el sitio público. */
export const requestBooking = (input: NewBooking) => run((db, now) => rules.createBooking(db, input, now, newId(), 'pendiente'));

export const addBooking = (input: NewBooking) => run((db, now) => rules.createBooking(db, input, now, newId(), 'confirmada'));
export const setStatus = (id: string, status: BookingStatus) => run((db, now) => rules.setStatus(db, id, status, now));
export const reschedule = (id: string, date: string, time: string) => run((db, now) => rules.reschedule(db, id, date, time, now));

export const saveTime = (date: string, time: string, replaces?: string) => run((db) => rules.saveTime(db, date, time, replaces));
export const removeTime = (date: string, time: string) => run((db) => rules.removeTime(db, date, time));
export const setTimeBlocked = (date: string, time: string, blocked: boolean) => run((db) => rules.setTimeBlocked(db, date, time, blocked));
export const setDayClosed = (date: string, closed: boolean) => run((db) => rules.setDayClosed(db, date, closed));
export const resetDay = (date: string) => run(() => ({ date, override: null }));

export const setWorkDay = (day: number, open: boolean) => run((db) => rules.setWorkDay(db, day, open));
export const setDuration = (duration: number) => run((db) => rules.setDuration(db, duration));
export const setWeeklyTimes = (days: number[], times: string[]) => run((db) => rules.setWeeklyTimes(db, days, times));
export const addWeeklyTime = (day: number, time: string) => run((db) => rules.addWeeklyTime(db, day, time));
export const removeWeeklyTime = (day: number, time: string) => run((db) => rules.removeWeeklyTime(db, day, time));

/** Solo existe en la maqueta. */
export const resetDemo = () => transact((_, now) => seed(now));

const tick = (listener: () => void) => {
  const id = setInterval(listener, 30_000);
  return () => clearInterval(id);
};
const minute = () => Object.values(nowInChile()).join(' ');

/** Fecha y hora actuales en Chile; `null` en el servidor. */
export function useNow(): Now | null {
  const value = useSyncExternalStore(tick, minute, () => '');
  return useMemo(() => (value ? { date: value.slice(0, 10), time: value.slice(11) } : null), [value]);
}
