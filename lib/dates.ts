import type { Now } from './types.ts';

// Las fechas son días de calendario 'YYYY-MM-DD'. Se operan a mediodía UTC
// para que ni la zona horaria ni el cambio de hora las muevan.
const utc = (date: string) => new Date(`${date}T12:00:00Z`);

export function nowInChile(instant = new Date()): Now {
  const part = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Santiago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${part.year}-${part.month}-${part.day}`, time: `${part.hour}:${part.minute}` };
}

export const addDays = (date: string, n: number) =>
  new Date(utc(date).getTime() + n * 86_400_000).toISOString().slice(0, 10);

/** Falso también para los días que no existen, como el 30 de febrero. */
export const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(utc(value).getTime()) && addDays(value, 0) === value;

export const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const weekday = (date: string) => utc(date).getUTCDay();

/** Lunes de la semana de esa fecha. */
export const startOfWeek = (date: string) => addDays(date, -((weekday(date) + 6) % 7));

export const addMonths = (month: string, n: number) => {
  const d = utc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
};

/** Semanas completas (lunes a domingo) que cubren el mes 'YYYY-MM'. */
export function monthGrid(month: string): string[] {
  const days: string[] = [];
  let day = startOfWeek(`${month}-01`);
  while (day.slice(0, 7) <= month) {
    for (let i = 0; i < 7; i++, day = addDays(day, 1)) days.push(day);
  }
  return days;
}

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', ...options }).format(utc(date));

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const longDate = (date: string) => capital(formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }));
export const shortDate = (date: string) => capital(formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' }));
export const monthName = (month: string) => capital(formatDate(`${month}-01`, { month: 'long', year: 'numeric' }));

export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
/** Orden de la semana en Chile: lunes primero. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const fromMinutes = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
