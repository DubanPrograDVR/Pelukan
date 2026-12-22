'use client';

import { useMemo, useSyncExternalStore } from 'react';
import type { Result } from './actions.ts';
import { nowInChile } from './dates.ts';
import { seed } from './seed.ts';
import type { DB, Now } from './types.ts';

const KEY = 'pelukan:v1';
const listeners = new Set<() => void>();
let cache: DB | null = null;
let raw: string | null = null;

function write(db: DB) {
  const next = JSON.stringify(db);
  localStorage.setItem(KEY, next);
  raw = next;
  cache = db;
}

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
      if (db.settings?.weekly && db.overrides && Array.isArray(db.bookings)) {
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

/** `null` mientras no se ha leído el navegador (estado de carga). */
export const useDB = () => useSyncExternalStore(subscribe, read, () => null);

/** Aplica un cambio sobre los datos más recientes. Devuelve el motivo si no se pudo. */
export function commit(change: (db: DB) => Result): string | null {
  const result = change(read());
  if ('error' in result) return result.error;
  try {
    write(result.db);
  } catch {
    return 'No pudimos guardar en este navegador. Revisa que no esté en modo privado o sin espacio.';
  }
  listeners.forEach((listener) => listener());
  return null;
}

export const resetDemo = () => commit(() => ({ db: seed(nowInChile()) }));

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
