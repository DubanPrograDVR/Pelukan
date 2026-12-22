'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ClientFields } from '@/components/ClientFields';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { SlotPicker } from '@/components/SlotPicker';
import { createBooking, validateClient, type ClientErrors } from '@/lib/actions';
import { daySlots } from '@/lib/availability';
import { business, serviceName, services, sizeName, whatsappLink } from '@/lib/content';
import { longDate, nowInChile, shortDate } from '@/lib/dates';
import { commit, useDB, useNow } from '@/lib/store';
import type { ClientData, DB, NewBooking, Now, ServiceId } from '@/lib/types';
import styles from './reservar.module.css';

type Draft = ClientData & { serviceId: ServiceId | ''; date: string; time: string };

const EMPTY: Draft = { serviceId: '', date: '', time: '', ownerName: '', phone: '', petName: '', breed: '', size: '', notes: '' };
const SESSION = 'pelukan:borrador';
const TITLES = ['¿Qué servicio necesitas?', '¿Qué día y a qué hora?', 'Sobre ti y tu perro', 'Revisa y confirma'];

const phoneText = (phone: string) => `+56 9 ${phone.slice(0, 4)} ${phone.slice(4)}`;

function initialDraft(params: URLSearchParams): Draft {
  let saved: Partial<Draft> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(SESSION) ?? '{}');
  } catch {
    // Sin borrador guardado.
  }
  const service = services.find((s) => s.id === params.get('servicio'))?.id;
  const date = params.get('fecha') ?? '';
  const time = params.get('hora') ?? '';
  const linked = /^\d{4}-(0\d|1[0-2])-([0-2]\d|3[01])$/.test(date) && /^\d{2}:\d{2}$/.test(time);
  return { ...EMPTY, ...saved, ...(service && { serviceId: service }), ...(linked && { date, time }) };
}

export function Loading() {
  return (
    <div className={styles.loading} role="status">
      <span className="sr-only">Cargando las horas disponibles</span>
      <div className="skeleton" style={{ height: '3rem' }} />
      <div className="skeleton" style={{ height: '20rem' }} />
    </div>
  );
}

export function Wizard() {
  const db = useDB();
  const now = useNow();
  return db && now ? <Steps db={db} now={now} /> : <Loading />;
}

const depth = () => (window.history.state?.pelukan as number | undefined) ?? 0;

/** El paso vive en la URL para que el botón atrás del teléfono funcione. */
const go = (step: number) => window.history.pushState({ pelukan: depth() + 1 }, '', `/reservar?paso=${step}`);

function Steps({ db, now }: { db: DB; now: Now }) {
  const params = useSearchParams();
  const [draft, setDraft] = useState(() => initialDraft(params));
  const [errors, setErrors] = useState<ClientErrors>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<NewBooking | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(0);

  const set = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !(key in patch))));
    setProblem('');
  };

  const slotFree = !!draft.date && daySlots(db, draft.date, now).some((s) => s.time === draft.time && s.state === 'disponible');
  const reachable = !draft.serviceId ? 1 : !slotFree ? 2 : Object.keys(validateClient(draft)).length ? 3 : 4;
  const requested = Number(params.get('paso')) || (params.get('servicio') ? 2 : 1);
  const step = Math.max(1, Math.min(requested, reachable));
  const taken = !!draft.time && !slotFree && requested > 2;

  // La hora se ocupó mientras llenaba los datos: vuelve al calendario y se queda
  // ahí hasta que continúe. `saving` evita confundirla con la reserva propia.
  useEffect(() => {
    if (!taken || saving) return;
    setProblem(`Las ${draft.time} ya no están disponibles.`);
    window.history.replaceState({ pelukan: depth() }, '', '/reservar?paso=2');
  }, [taken, saving, draft.time]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION, JSON.stringify(done ? { ownerName: draft.ownerName, phone: draft.phone } : draft));
    } catch {
      // El borrador solo es una comodidad.
    }
  }, [draft, done]);

  // Al cambiar de pantalla: arriba y con el foco en el título, para lectores de pantalla.
  useEffect(() => {
    if (shown.current && shown.current !== step) {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
    shown.current = step;
  }, [step]);

  useEffect(() => {
    const leaveSuccess = () => setDone(null);
    window.addEventListener('popstate', leaveSuccess);
    return () => window.removeEventListener('popstate', leaveSuccess);
  }, []);

  const back = () => (depth() > 0 ? window.history.back() : window.history.replaceState({ pelukan: 0 }, '', `/reservar?paso=${step - 1}`));

  const confirm = () => {
    setSaving(true);
    // Pausa breve para simular el guardado y que se note el estado.
    setTimeout(() => {
      const input = draft as NewBooking;
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const error = commit((data) => createBooking(data, input, nowInChile(), id));
      setSaving(false);
      if (error) return setProblem(error);
      setDone(input);
      setDraft({ ...EMPTY, ownerName: input.ownerName, phone: input.phone });
      window.scrollTo(0, 0);
    }, 600);
  };

  if (done) {
    return (
      <Success
        booking={done}
        onAnother={() => {
          setDone(null);
          go(1);
        }}
      />
    );
  }

  const when = draft.date && draft.time ? `${shortDate(draft.date)}, ${draft.time}` : '';

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        {step > 1 ? (
          <button type="button" className="btn btn-line btn-icon" aria-label="Paso anterior" onClick={back}>
            <Icon name="left" />
          </button>
        ) : (
          <Link href="/" className="btn btn-line btn-icon" aria-label="Volver al inicio">
            <Icon name="left" />
          </Link>
        )}
        <Logo />
        <Link href="/" className={styles.exit}>Salir</Link>
      </header>

      <div className={styles.layout}>
        <main className={styles.main}>
          <div className={styles.comb} role="img" aria-label={`Paso ${step} de 4`}>
            {Array.from({ length: 24 }, (_, i) => (
              <span key={i} data-on={i < step * 6} style={{ transitionDelay: `${(i % 6) * 30}ms` }} />
            ))}
          </div>

          <div className={styles.title}>
            <h1 ref={heading} tabIndex={-1}>{TITLES[step - 1]}</h1>
            {step > 1 && step < 4 && (
              <p className={styles.sofar}>
                {serviceName(draft.serviceId)}
                {step === 3 && when && ` · ${when}`}
              </p>
            )}
          </div>

          {problem && (
            <p className="alert" role="alert">
              {problem} Elige otra hora; tus datos siguen aquí.
            </p>
          )}

          <div key={step} className={styles.step}>
            {step === 1 && (
              <ul className={styles.services}>
                {services.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={draft.serviceId === s.id}
                      onClick={() => {
                        set({ serviceId: s.id });
                        go(slotFree ? 3 : 2);
                      }}
                    >
                      <span>
                        <strong>{s.name}</strong>
                        <span>{s.detail}</span>
                      </span>
                      <Icon name="right" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {step === 1 && slotFree && <p className="hint">Hora elegida: {when}. Queda tuya al confirmar.</p>}

            {step === 2 && (
              <>
                <SlotPicker db={db} now={now} date={draft.date} time={draft.time} onPick={(date, time) => set({ date, time })} />
                <Actions note={slotFree ? when : 'Elige un día y una hora'}>
                  <button type="button" className="btn btn-lg" disabled={!slotFree} onClick={() => go(3)}>Continuar</button>
                </Actions>
              </>
            )}

            {step === 3 && (
              <form
                noValidate
                className={styles.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  const found = validateClient(draft);
                  setErrors(found);
                  if (!Object.keys(found).length) return go(4);
                  const form = e.currentTarget;
                  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
                }}
              >
                <ClientFields value={draft} errors={errors} onChange={set} />
                <Actions>
                  <button type="submit" className="btn btn-lg">Revisar reserva</button>
                </Actions>
              </form>
            )}

            {step === 4 && (
              <>
                <dl className={styles.review}>
                  <Row label="Servicio" onEdit={() => go(1)}>{serviceName(draft.serviceId)}</Row>
                  <Row label="Día y hora" onEdit={() => go(2)}>
                    {longDate(draft.date)}, a las {draft.time}
                  </Row>
                  <Row label="Tu perro" onEdit={() => go(3)}>
                    {[draft.petName, draft.breed, sizeName(draft.size)].filter(Boolean).join(' · ')}
                    {draft.notes && <span className="hint">{draft.notes}</span>}
                  </Row>
                  <Row label="Tus datos" onEdit={() => go(3)}>
                    {draft.ownerName}
                    <span>{phoneText(draft.phone)}</span>
                  </Row>
                </dl>
                <Actions note="No se cobra nada en esta página.">
                  <button type="button" className="btn btn-lg" disabled={saving} onClick={confirm}>
                    {saving ? <><span className={styles.spinner} /> Guardando tu hora…</> : 'Confirmar reserva'}
                  </button>
                </Actions>
              </>
            )}
          </div>
        </main>

        <aside className={styles.aside} aria-label="Tu reserva hasta ahora">
          <div className={styles.asidePhoto}>
            <Image src="/fotos/real-10.jpg" alt="" fill sizes="20rem" />
          </div>
          <dl>
            <div><dt>Servicio</dt><dd>{serviceName(draft.serviceId) || 'Por elegir'}</dd></div>
            <div><dt>Hora</dt><dd>{when || 'Por elegir'}</dd></div>
            <div><dt>Perro</dt><dd>{draft.petName || 'Por completar'}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Actions({ note, children }: { note?: string; children: ReactNode }) {
  return (
    <div className={styles.actions}>
      {note && <p aria-live="polite">{note}</p>}
      {children}
    </div>
  );
}

function Row({ label, onEdit, children }: { label: string; onEdit: () => void; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
      <dd>
        <button type="button" className="btn btn-line btn-sm" onClick={onEdit} aria-label={`Cambiar ${label.toLowerCase()}`}>
          Cambiar
        </button>
      </dd>
    </div>
  );
}

function Success({ booking, onAnother }: { booking: NewBooking; onAnother: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const message = `Hola, reservé una hora en la web. Perro: ${booking.petName} (${sizeName(booking.size).toLowerCase()}). Servicio: ${serviceName(booking.serviceId)}. Cuándo: ${longDate(booking.date).toLowerCase()} a las ${booking.time}. Soy ${booking.ownerName}.`;

  return (
    <main className={styles.success}>
      <svg className={styles.check} viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r="46" />
        <path d="M28 50l13 13 27-29" />
      </svg>
      <h1 ref={heading} tabIndex={-1}>¡Listo! {booking.petName} tiene su hora</h1>
      <div className={styles.ticket}>
        <p className={styles.ticketDay}>{longDate(booking.date)}</p>
        <p className={styles.ticketTime}>{booking.time}</p>
        <p>{serviceName(booking.serviceId)}</p>
        <p>{business.address}, Molina</p>
        <span className="badge badge-pendiente">Pendiente de confirmación</span>
      </div>
      <p>Claudia te la confirmará por WhatsApp al {phoneText(booking.phone)}.</p>
      <div className={styles.successActions}>
        <a className="btn btn-lg" href={whatsappLink(message)} target="_blank" rel="noreferrer">
          <Icon name="whatsapp" /> Enviar resumen por WhatsApp
        </a>
        <button type="button" className="btn btn-line" onClick={onAnother}>Reservar para otro perro</button>
        <Link href="/" className="btn btn-line">Volver al inicio</Link>
      </div>
      <p className="hint">
        Maqueta: WhatsApp se abre con el mensaje escrito hacia el número real del negocio. Si solo estás probando, no lo envíes.
      </p>
    </main>
  );
}
