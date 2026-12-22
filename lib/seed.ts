// Datos de ejemplo, relativos a hoy para que la demo siempre se vea viva.
// Nombres y teléfonos son ficticios (los +56 9 0000 … no están asignados).
import { addDays, weekday } from './dates.ts';
import { isPast } from './availability.ts';
import type { Booking, BookingStatus, DB, DayOverride, Now, ServiceId, Size } from './types.ts';

type Client = [owner: string, pet: string, breed: string, size: Size, service: ServiceId, notes?: string];

const CLIENTS: Client[] = [
  ['María José Rojas', 'Rocky', 'Poodle', 'pequeno', 'completo', 'Le asusta el secador.'],
  ['Camila Fuentes', 'Lola', 'Shih Tzu', 'pequeno', 'bano'],
  ['Jorge Valdés', 'Max', 'Golden retriever', 'grande', 'completo', 'Pelaje con nudos detrás de las orejas.'],
  ['Antonia Muñoz', 'Frida', 'Mestiza', 'mediano', 'higiene'],
  ['Pedro Sepúlveda', 'Toby', 'Cocker spaniel', 'mediano', 'corte'],
  ['Valentina Araya', 'Nala', 'Maltés', 'pequeno', 'completo'],
  ['Rodrigo Cáceres', 'Simón', 'Schnauzer', 'mediano', 'corte', 'Barba larga, por favor.'],
  ['Francisca Leiva', 'Mora', 'Yorkshire', 'pequeno', 'bano'],
];

// [día, turno, estado, cliente]; día negativo = días de atención anteriores.
const PLAN: [number, number, BookingStatus, number][] = [
  [0, 1, 'confirmada', 0],
  [0, 5, 'confirmada', 1],
  [1, 1, 'confirmada', 2],
  [1, 5, 'pendiente', 3],
  [2, 0, 'pendiente', 4],
  [2, 2, 'confirmada', 5],
  [3, 4, 'cancelada', 6],
  [4, 2, 'confirmada', 7],
  [-1, 0, 'finalizada', 5],
  [-1, 2, 'finalizada', 6],
  [-2, 1, 'finalizada', 7],
  [-2, 3, 'cancelada', 0],
  [-3, 2, 'finalizada', 2],
  [-4, 0, 'finalizada', 1],
];

export function seed(now: Now): DB {
  const day = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00'];
  const settings = {
    duration: 90,
    workDays: [1, 2, 3, 4, 5, 6],
    weekly: [[], day, day, day, day, day, ['10:00', '11:30', '13:00']],
  };
  const overrides: Record<string, DayOverride> = {};
  const year = Number(now.date.slice(0, 4));
  for (const y of [year, year + 1]) {
    for (const holiday of ['01-01', '12-25']) overrides[`${y}-${holiday}`] = { closed: true };
  }

  const open = (date: string) => settings.workDays.includes(weekday(date)) && !overrides[date]?.closed;
  const collect = (step: 1 | -1, from: number) => {
    const days: string[] = [];
    for (let i = from; days.length < 5; i++) {
      const date = addDays(now.date, i * step);
      if (open(date)) days.push(date);
    }
    return days;
  };
  const upcoming = collect(1, 0);
  const previous = collect(-1, 1);

  const bookings: Booking[] = [];
  for (const [offset, turn, status, client] of PLAN) {
    const date = offset >= 0 ? upcoming[offset] : previous[-offset - 1];
    const times = settings.weekly[weekday(date)];
    const time = times[turn % times.length];
    if (status !== 'cancelada' && bookings.some((b) => b.date === date && b.time === time && b.status !== 'cancelada')) {
      continue;
    }
    const [ownerName, petName, breed, size, serviceId, notes = ''] = CLIENTS[client];
    bookings.push({
      id: `ejemplo-${bookings.length + 1}`,
      date,
      time,
      serviceId,
      ownerName,
      petName,
      breed,
      size,
      notes,
      phone: `0000${String(1001 + client)}`,
      status: status !== 'cancelada' && isPast(date, time, now) ? 'finalizada' : status,
      createdAt: `${addDays(date, -3)} 12:00`,
    });
  }

  // Un turno bloqueado el próximo día de atención, para mostrar ese estado.
  const sample = upcoming[1];
  const lunch = settings.weekly[weekday(sample)][3];
  if (lunch && !bookings.some((b) => b.date === sample && b.time === lunch)) overrides[sample] = { blocked: [lunch] };

  return { settings, overrides, bookings };
}
