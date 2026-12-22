'use client';

import { useState } from 'react';
import { ClientFields } from '@/components/ClientFields';
import { Dialog } from '@/components/Dialog';
import { SlotPicker } from '@/components/SlotPicker';
import { createBooking, setStatus, validateClient, type ClientErrors } from '@/lib/actions';
import { services } from '@/lib/content';
import { nowInChile } from '@/lib/dates';
import { commit } from '@/lib/store';
import type { ClientData, DB, Now, ServiceId } from '@/lib/types';
import styles from '@/app/admin/admin.module.css';

const EMPTY: ClientData = { ownerName: '', phone: '', petName: '', breed: '', size: '', notes: '' };

type Props = { db: DB; now: Now; date?: string; time?: string; onClose: () => void; onSaved: (message: string) => void };

/** Para quien llama o escribe: la encargada anota la hora y queda confirmada. */
export function NewBookingDialog({ db, now, date = '', time = '', onClose, onSaved }: Props) {
  const [serviceId, setServiceId] = useState<ServiceId>('completo');
  const [slot, setSlot] = useState({ date, time });
  const [client, setClient] = useState(EMPTY);
  const [errors, setErrors] = useState<ClientErrors>({});
  const [error, setError] = useState('');

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validateClient(client);
    setErrors(found);
    if (Object.keys(found).length) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return setError('Faltan datos del cliente o del perro.');
    }
    if (!slot.time) return setError('Elige un día y una hora.');
    const id = `${Date.now().toString(36)}a`;
    const problem = commit((data) => {
      const created = createBooking(data, { ...client, ...slot, serviceId }, nowInChile(), id);
      return 'error' in created ? created : setStatus(created.db, id, 'confirmada');
    });
    if (problem) return setError(problem);
    onSaved(`Reserva de ${client.petName} guardada a las ${slot.time}.`);
    onClose();
  };

  return (
    <Dialog title="Nueva reserva" onClose={onClose}>
      <form noValidate className={styles.stack} onSubmit={save}>
        <fieldset className="field">
          <legend className="label">Servicio</legend>
          <div className="choices">
            {services.map((s) => (
              <button key={s.id} type="button" className="chip" aria-pressed={serviceId === s.id} onClick={() => setServiceId(s.id)}>
                {s.name}
              </button>
            ))}
          </div>
        </fieldset>
        <SlotPicker db={db} now={now} date={slot.date} time={slot.time} onPick={(d, t) => setSlot({ date: d, time: t })} />
        <ClientFields staff value={client} errors={errors} onChange={(patch) => setClient((c) => ({ ...c, ...patch }))} />
        {error && <p className="alert" role="alert">{error}</p>}
        <button type="submit" className="btn btn-lg">Guardar reserva</button>
      </form>
    </Dialog>
  );
}
