'use client';

import { useState } from 'react';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import { SlotPicker } from '@/components/SlotPicker';
import { nextStatus, without } from '@/lib/actions';
import { serviceName, sizeName, whatsappLink } from '@/lib/content';
import { longDate, shortDate } from '@/lib/dates';
import { reschedule, setStatus } from '@/lib/store';
import type { BookingStatus, DB, Now } from '@/lib/types';
import { StatusBadge } from './shared';
import styles from '@/app/admin/admin.module.css';

type Props = { db: DB; now: Now; id: string; onClose: () => void };

export function BookingDialog({ db, now, id, onClose }: Props) {
  const [mode, setMode] = useState<'ver' | 'mover' | 'cancelar'>('ver');
  const [target, setTarget] = useState({ date: '', time: '' });
  const [error, setError] = useState('');
  const booking = db.bookings.find((b) => b.id === id);
  if (!booking) return null;

  const next = nextStatus(booking, now);
  const run = async (saving: Promise<string | null>) => {
    const problem = await saving;
    setError(problem ?? '');
    if (!problem) setMode('ver');
  };
  const change = (status: BookingStatus) => run(setStatus(id, status));
  const alert = error && <p className="alert" role="alert">{error}</p>; // Junto a los botones, no fuera de la vista.

  const fields: [string, string][] = [
    ['Cliente', booking.ownerName],
    ['Teléfono', `+56 9 ${booking.phone.slice(0, 4)} ${booking.phone.slice(4)}`],
    ['Mascota', booking.petName],
    ['Raza', booking.breed || 'Sin indicar'],
    ['Tamaño', sizeName(booking.size)],
    ['Servicio', serviceName(booking.serviceId)],
    ['Fecha y hora', `${longDate(booking.date)}, ${booking.time}`],
    ['Observaciones', booking.notes || 'Ninguna'],
  ];

  return (
    <Dialog title={`${booking.petName}, ${booking.time}`} onClose={onClose}>
      <p><StatusBadge status={booking.status} /></p>

      {mode === 'mover' ? (
        <>
          <p>Ahora: <strong>{longDate(booking.date)}, {booking.time}</strong>. Elige la hora nueva.</p>
          <SlotPicker db={without(db, id)} now={now} date={target.date} time={target.time} onPick={(date, time) => setTarget({ date, time })} />
          {alert}
          <div className={styles.actions}>
            <button type="button" className="btn" disabled={!target.time} onClick={() => run(reschedule(id, target.date, target.time))}>
              {target.time ? `Mover: ${shortDate(target.date).toLowerCase()}, ${target.time}` : 'Elige una hora'}
            </button>
            <button type="button" className="btn btn-line" onClick={() => setMode('ver')}>Dejar como estaba</button>
          </div>
        </>
      ) : (
        <>
          <dl className={styles.fields}>
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          {alert}
          {mode === 'cancelar' ? (
            <div className={styles.actions}>
              <p>¿Cancelar la hora de {booking.petName}? Las {booking.time} quedarán libres.</p>
              <button type="button" className="btn btn-danger" onClick={() => change('cancelada')}>Sí, cancelar</button>
              <button type="button" className="btn btn-line" onClick={() => setMode('ver')}>No, conservar</button>
            </div>
          ) : (
            <div className={styles.actions}>
              {next.includes('confirmada') && (
                <button type="button" className="btn" onClick={() => change('confirmada')}><Icon name="check" /> Confirmar</button>
              )}
              {next.includes('finalizada') && (
                <button type="button" className="btn" onClick={() => change('finalizada')}><Icon name="check" /> Marcar finalizada</button>
              )}
              {booking.status === 'confirmada' && !next.includes('finalizada') && (
                <p className="hint">Cuando llegue la hora podrás marcarla como finalizada.</p>
              )}
              {next.length > 0 && (
                <>
                  <button type="button" className="btn btn-line" onClick={() => setMode('mover')}><Icon name="calendar" /> Reprogramar</button>
                  <button type="button" className="btn btn-danger" onClick={() => setMode('cancelar')}>Cancelar hora</button>
                </>
              )}
              <a
                className="btn btn-line"
                href={whatsappLink(`Hola ${booking.ownerName.split(' ')[0]}, te escribimos de Pelukán por la hora de ${booking.petName}: ${longDate(booking.date).toLowerCase()} a las ${booking.time}.`, `569${booking.phone}`)}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="whatsapp" /> Escribir a {booking.ownerName.split(' ')[0]}
              </a>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
