import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as actions from './actions.ts';
import { crosses, daySlots, generateTimes, nextFree } from './availability.ts';
import { isDate, isTime, monthGrid, nowInChile, startOfWeek, weekday } from './dates.ts';
import { seed } from './seed.ts';
import type { DB, NewBooking } from './types.ts';

const MONDAY = '2027-03-15';
const TUESDAY = '2027-03-16';
const now = { date: MONDAY, time: '10:00' };
const db: DB = {
  settings: { duration: 90, workDays: [1, 2], weekly: [[], ['09:00', '10:30', '12:00'], ['09:00'], [], [], [], []] },
  overrides: {},
  bookings: [],
};
const input: NewBooking = {
  date: MONDAY, time: '10:30', serviceId: 'bano',
  ownerName: 'Ana', phone: '12345678', petName: 'Coco', breed: '', size: 'mediano', notes: '',
};

/** Aplica el cambio o falla con el motivo. */
const ok = (d: DB, r: actions.Result): DB => {
  if ('error' in r) assert.fail(r.error);
  return actions.apply(d, r);
};
const no = (r: actions.Result, why?: string) => assert.ok('error' in r, why);
const book = (d: DB, patch: Partial<NewBooking> = {}, id = 'a') => actions.createBooking(d, { ...input, ...patch }, now, id, 'pendiente');
const states = (d: DB, date = MONDAY) => daySlots(d, date, now).map((s) => s.state);

test('las horas pasadas y los días sin atención no se ofrecen', () => {
  assert.deepEqual(states(db), ['pasado', 'disponible', 'disponible']);
  assert.deepEqual(states(db, '2027-03-17'), []);
  assert.deepEqual(nextFree(db, now), { date: MONDAY, time: '10:30' });
});

test('una reserva ocupa la hora y no se puede duplicar', () => {
  const after = ok(db, book(db));
  assert.equal(states(after)[1], 'reservado');
  no(book(after, {}, 'b'));
  no(book(db, { time: '09:00' }), 'pasado');
  no(book(db, { phone: '123' }), 'teléfono');
  no(book(db, { size: 'enorme' as 'grande' }), 'tamaño que no existe');
  no(book(db, { serviceId: 'spa' as 'bano' }), 'servicio que no existe');
  const [saved] = ok(db, book(db, { petName: ' Coco ', notes: '  ' })).bookings;
  assert.deepEqual([saved.petName, saved.notes, saved.duration], ['Coco', '', 90]);
});

test('cancelar libera la hora; reprogramar la mueve', () => {
  const after = ok(db, book(db));
  assert.equal(states(ok(after, actions.setStatus(after, 'a', 'cancelada', now)))[1], 'disponible');
  assert.deepEqual(states(ok(after, actions.reschedule(after, 'a', MONDAY, '12:00', now))), ['pasado', 'disponible', 'reservado']);
  no(actions.setStatus(after, 'a', 'finalizada', now), 'pendiente no salta a finalizada');
});

test('solo se finaliza una atención que ya empezó; repetir un cambio no es error', () => {
  const after = ok(db, actions.createBooking(db, input, now, 'a', 'confirmada'));
  no(actions.setStatus(after, 'a', 'finalizada', now), 'todavía no llega la hora');
  ok(after, actions.setStatus(after, 'a', 'confirmada', now));
  const done = ok(after, actions.setStatus(after, 'a', 'finalizada', { date: MONDAY, time: '10:30' }));
  assert.equal(done.bookings[0].status, 'finalizada');
});

test('ninguna vía deja reservar una hora que se cruza con otra reserva', () => {
  assert.ok(crosses({ time: '10:00', duration: 90 }, { time: '11:00', duration: 30 }));
  assert.ok(!crosses({ time: '10:00', duration: 60 }, { time: '11:00', duration: 60 }), 'uno termina cuando empieza el otro');
  const after = ok(db, book(db));

  const regenerated = ok(after, actions.setWeeklyTimes(after, [1], ['10:15', '12:00']));
  assert.deepEqual(states(regenerated), ['cruzado', 'reservado', 'disponible']);
  no(book(regenerated, { time: '10:15' }, 'b'));

  // La reserva sigue durando lo que duraba; los turnos nuevos duran lo que diga el horario.
  const longer = ok(after, actions.setDuration(after, 120));
  assert.deepEqual(states(longer), ['pasado', 'reservado', 'disponible']);
  const late = ok(longer, actions.reschedule(longer, 'a', MONDAY, '12:00', now));
  assert.deepEqual(states(late), ['pasado', 'cruzado', 'reservado']);
  assert.deepEqual(states(ok(after, actions.setDuration(after, 30))), ['pasado', 'reservado', 'disponible']);

  // Una reserva puede correrse a una hora que solo topaba con ella misma.
  const moved = ok(regenerated, actions.reschedule(regenerated, 'a', MONDAY, '10:15', now));
  assert.deepEqual(states(moved), ['reservado', 'disponible']);
});

test('no se quita ni bloquea una hora reservada; no se crean turnos cruzados', () => {
  const after = ok(db, book(db));
  no(actions.removeTime(after, MONDAY, '10:30'));
  no(actions.setTimeBlocked(after, MONDAY, '10:30', true));
  no(actions.saveTime(after, MONDAY, '11:00'));
  no(actions.addWeeklyTime(db, 1, '09:30'));
  no(actions.saveTime(db, MONDAY, '25:00'));
  no(actions.setDuration(db, 0));
  assert.equal(states(ok(after, actions.saveTime(after, MONDAY, '15:00'))).length, 4);
});

test('el bloqueo acompaña a la hora: se mueve al editarla y se va al eliminarla', () => {
  const blocked = ok(db, actions.setTimeBlocked(db, TUESDAY, '09:00', true));
  assert.deepEqual(states(blocked, TUESDAY), ['bloqueado']);
  assert.deepEqual(states(ok(blocked, actions.setTimeBlocked(blocked, TUESDAY, '09:00', false)), TUESDAY), ['disponible']);

  const edited = ok(blocked, actions.saveTime(blocked, TUESDAY, '08:30', '09:00'));
  assert.deepEqual(daySlots(edited, TUESDAY, now).map((s) => [s.time, s.state]), [['08:30', 'bloqueado']]);

  const removed = ok(blocked, actions.removeTime(blocked, TUESDAY, '09:00'));
  assert.deepEqual(states(ok(removed, actions.saveTime(removed, TUESDAY, '09:00')), TUESDAY), ['disponible']);

  assert.deepEqual(ok(db, actions.saveTime(db, TUESDAY, '09:00', '09:00')).overrides, {}, 'guardar sin cambios no toca el día');
});

test('bloquear el día cierra lo libre y conserva las reservas', () => {
  const after = ok(db, book(db));
  const closed = ok(after, actions.setDayClosed(after, MONDAY, true));
  assert.deepEqual(states(closed), ['pasado', 'reservado', 'bloqueado']);
  assert.deepEqual(ok(closed, { date: MONDAY, override: null }).overrides, {});
});

test('el horario habitual se replica a otros días', () => {
  const after = ok(db, actions.setWeeklyTimes(db, [3, 4], generateTimes('09:00', '12:00', 90)));
  assert.deepEqual(after.settings.weekly[4], ['09:00', '10:30', '12:00']);
  assert.ok(after.settings.workDays.includes(3));
  assert.deepEqual(ok(after, actions.removeWeeklyTime(after, 4, '10:30')).settings.weekly[4], ['09:00', '12:00']);
  assert.ok(!ok(after, actions.setWorkDay(after, 3, false)).settings.workDays.includes(3));
});

test('la web ofrece horas hasta el tercer mes siguiente; el panel puede anotar más lejos', () => {
  const lonely = ok({ ...db, settings: { ...db.settings, workDays: [] } }, actions.saveTime(db, '2027-06-30', '11:00'));
  assert.deepEqual(nextFree(lonely, now), { date: '2027-06-30', time: '11:00' });
  const july = { ...input, date: '2027-07-05', time: '09:00' };
  no(actions.createBooking(db, july, now, 'a', 'pendiente'), 'fuera de lo que muestra el calendario');
  ok(db, actions.createBooking(db, july, now, 'a', 'confirmada'));
});

test('el teléfono queda en 8 dígitos se escriba como se escriba', () => {
  const type = (text: string) => [...text].reduce((value, key) => actions.localPhone(value + key), '');
  for (const text of ['12345678', '912345678', '+56912345678', '56 9 1234 5678', '0056912345678']) {
    assert.equal(type(text), '12345678', `tecla a tecla: ${text}`);
    assert.equal(actions.localPhone(text), '12345678', `pegado: ${text}`);
  }
  assert.equal(type('56912345'), '56912345', 'un número que parte con 569 es válido');
  assert.ok(actions.validateClient({ ...input, phone: type('123456789') }).phone, 'un dígito de más se avisa');
});

test('fechas: hora de Chile, semana desde lunes, mes en semanas completas, solo días que existen', () => {
  assert.deepEqual(nowInChile(new Date('2027-01-01T02:30:00Z')), { date: '2026-12-31', time: '23:30' });
  assert.equal(weekday(MONDAY), 1);
  assert.equal(startOfWeek('2027-03-21'), MONDAY);
  assert.equal(monthGrid('2027-03').length, 35);
  assert.ok(isDate('2028-02-29') && isTime('23:59'));
  for (const bad of ['2027-02-30', '2027-00-10', '2027-01-00', '2027-13-01', '27-1-1', '']) assert.ok(!isDate(bad), bad);
  // El 31 de abril «cae» en lunes 1 de mayo: sin control se guardaría como otro día.
  const april = (date: string) => actions.createBooking(db, { ...input, date, time: '09:00' }, { date: '2028-04-01', time: '10:00' }, 'a', 'confirmada');
  ok(db, april('2028-05-01'));
  no(april('2028-04-31'), '31 de abril');
});

test('los datos de ejemplo nunca traen dos reservas activas que se crucen', () => {
  for (const date of ['2026-12-22', '2026-12-26', '2026-12-31', '2027-02-28']) {
    const data = seed({ date, time: '11:00' });
    const active = data.bookings.filter((b) => b.status !== 'cancelada');
    for (const a of active) assert.ok(!active.some((b) => b !== a && b.date === a.date && crosses(a, b)), `${date}: ${a.petName}`);
    assert.ok(nextFree(data, { date, time: '11:00' }), date);
    assert.ok(active.some((b) => actions.nextStatus(b, { date, time: '00:01' }).includes('finalizada')), `${date}: algo que finalizar`);
  }
});
