import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as actions from './actions.ts';
import { daySlots, generateTimes, nextFree } from './availability.ts';
import { monthGrid, nowInChile, startOfWeek, weekday } from './dates.ts';
import { seed } from './seed.ts';
import type { DB, NewBooking } from './types.ts';

const MONDAY = '2027-03-15';
const now = { date: MONDAY, time: '10:00' };
const db: DB = {
  settings: { duration: 90, workDays: [1, 2], weekly: [[], ['09:00', '10:30', '12:00'], ['09:00'], [], [], [], []] },
  overrides: {},
  bookings: [],
};
const booking: NewBooking = {
  date: MONDAY, time: '10:30', serviceId: 'bano',
  ownerName: 'Ana', phone: '12345678', petName: 'Coco', breed: '', size: 'mediano', notes: '',
};

const ok = (r: actions.Result): DB => {
  if ('error' in r) assert.fail(r.error);
  return r.db;
};
const states = (d: DB, date = MONDAY) => daySlots(d, date, now).map((s) => s.state);

test('las horas pasadas y los días sin atención no se ofrecen', () => {
  assert.deepEqual(states(db), ['pasado', 'disponible', 'disponible']);
  assert.deepEqual(states(db, '2027-03-17'), []);
  assert.deepEqual(nextFree(db, now), { date: MONDAY, time: '10:30' });
});

test('una reserva ocupa la hora y no se puede duplicar', () => {
  const after = ok(actions.createBooking(db, booking, now, 'a'));
  assert.equal(states(after)[1], 'reservado');
  assert.ok('error' in actions.createBooking(after, booking, now, 'b'));
  assert.ok('error' in actions.createBooking(db, { ...booking, time: '09:00' }, now, 'c'), 'pasado');
  assert.ok('error' in actions.createBooking(db, { ...booking, phone: '123' }, now, 'd'), 'teléfono');
  const trimmed = ok(actions.createBooking(db, { ...booking, petName: ' Coco ', notes: '  ' }, now, 'e')).bookings[0];
  assert.deepEqual([trimmed.petName, trimmed.notes], ['Coco', '']);
});

test('cancelar libera la hora; reprogramar la mueve', () => {
  const after = ok(actions.createBooking(db, booking, now, 'a'));
  assert.equal(states(ok(actions.setStatus(after, 'a', 'cancelada')))[1], 'disponible');
  const moved = ok(actions.reschedule(after, 'a', MONDAY, '12:00', now));
  assert.deepEqual(states(moved), ['pasado', 'disponible', 'reservado']);
  assert.ok('error' in actions.setStatus(after, 'a', 'finalizada'), 'pendiente no salta a finalizada');
});

test('no se quita ni bloquea una hora reservada; no se crean turnos cruzados', () => {
  const after = ok(actions.createBooking(db, booking, now, 'a'));
  assert.ok('error' in actions.removeTime(after, MONDAY, '10:30'));
  assert.ok('error' in actions.toggleTimeBlock(after, MONDAY, '10:30'));
  assert.ok('error' in actions.saveTime(after, MONDAY, '11:00'));
  assert.equal(states(ok(actions.saveTime(after, MONDAY, '15:00'))).length, 4);
});

test('bloquear el día cierra lo libre y conserva las reservas', () => {
  const after = ok(actions.createBooking(db, booking, now, 'a'));
  assert.deepEqual(states(ok(actions.toggleDayClosed(after, MONDAY))), ['pasado', 'reservado', 'bloqueado']);
});

test('el horario habitual se replica a otros días', () => {
  const after = ok(actions.setWeeklyTimes(db, [3, 4], generateTimes('09:00', '12:00', 90)));
  assert.deepEqual(after.settings.weekly[4], ['09:00', '10:30', '12:00']);
  assert.ok(after.settings.workDays.includes(3));
});

test('fechas: hora de Chile, semana desde lunes, mes en semanas completas', () => {
  assert.deepEqual(nowInChile(new Date('2027-01-01T02:30:00Z')), { date: '2026-12-31', time: '23:30' });
  assert.equal(weekday(MONDAY), 1);
  assert.equal(startOfWeek('2027-03-21'), MONDAY);
  assert.equal(monthGrid('2027-03').length, 35);
});

test('los datos de ejemplo nunca traen dos reservas activas en la misma hora', () => {
  for (const date of ['2026-12-22', '2026-12-26', '2026-12-31', '2027-02-28']) {
    const data = seed({ date, time: '11:00' });
    const keys = data.bookings.filter((b) => b.status !== 'cancelada').map((b) => `${b.date} ${b.time}`);
    assert.equal(new Set(keys).size, keys.length, date);
    assert.ok(nextFree(data, { date, time: '11:00' }), date);
  }
});
