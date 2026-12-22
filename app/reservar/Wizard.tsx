'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ClientFields } from '@/components/ClientFields';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { SlotPicker } from '@/components/SlotPicker';
import { validateClient, type ClientErrors } from '@/lib/actions';
import { isFree, isOffered } from '@/lib/availability';
import { business, serviceName, services, sizeName, whatsappLink } from '@/lib/content';
import { isTime, longDate, shortDate } from '@/lib/dates';
import { requestBooking, useAgenda, useNow } from '@/lib/store';
import type { Agenda, ClientData, NewBooking, Now, ServiceId } from '@/lib/types';
import { ServiceIcon } from '@/components/ServiceIcon';
import styles from './reservar.module.css';

type Draft = ClientData & { serviceId: ServiceId | ''; date: string; time: string };

const EMPTY: Draft = { serviceId: '', date: '', time: '', ownerName: '', phone: '', petName: '', breed: '', size: '', notes: '' };
const SESSION = 'pelukan:borrador';
const TITLES = ['¿Qué servicio necesitas?', '¿Qué día y a qué hora?', 'Sobre ti y tu perro', 'Revisa y confirma'];

const phoneText = (phone: string) => `+56 9 ${phone.slice(0, 4)} ${phone.slice(4)}`;

function initialDraft(params: URLSearchParams, now: Now): Draft {
  let saved: Partial<Draft> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(SESSION) ?? '{}');
  } catch {
    // Sin borrador guardado.
  }
  const service = services.find((s) => s.id === params.get('servicio'))?.id;
  const date = params.get('fecha') ?? '';
  const time = params.get('hora') ?? '';
  const linked = isOffered(date, now) && isTime(time);
  return { ...EMPTY, ...saved, ...(service && { serviceId: service }), ...(linked && { date, time }) };
}

/** Encabezado cuyo borde de peine es también el avance: cada paso llena otro cuarto. */
function Top({ step = 0, back }: { step?: number; back?: ReactNode }) {
  return (
    <>
      <header className={styles.top}>
        <div>{back}</div>
        <Logo />
        <div>{step > 0 && <Link href="/" className={styles.exit}>Salir</Link>}</div>
      </header>
      <div
        className={`comb-edge ${styles.progress}`}
        style={{ '--paso': step } as CSSProperties}
        {...(step > 0 && { role: 'img', 'aria-label': `Paso ${step} de 4` })}
      />
    </>
  );
}

export function Loading() {
  return (
    <>
      <Top />
      <div className={styles.loading} role="status">
        <span className="sr-only">Cargando las horas disponibles</span>
        <div className="skeleton" style={{ height: '3rem' }} />
        <div className="skeleton" style={{ height: '20rem' }} />
      </div>
    </>
  );
}

export function Wizard() {
  const db = useAgenda();
  const now = useNow();
  return db && now ? <Steps db={db} now={now} /> : <Loading />;
}

/** Cada pantalla guarda en el historial su posición y la del último calendario visto, para poder volver a él. */
type Trail = { pelukan?: number; calendario?: number };
const trail = (): Trail => window.history.state ?? {};

function Steps({ db, now }: { db: Agenda; now: Now }) {
  const params = useSearchParams();
  const [draft, setDraft] = useState(() => initialDraft(params, now));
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

  const slotFree = isFree(db, draft.date, draft.time, now);
  const reachable = !draft.serviceId ? 1 : !slotFree ? 2 : Object.keys(validateClient(draft)).length ? 3 : 4;
  const requested = Number(params.get('paso')) || (params.get('servicio') ? 2 : 1);
  const step = Math.max(1, Math.min(requested, reachable));

  /** El paso vive en la URL para que el botón atrás del teléfono funcione. */
  const go = (next: number) => {
    const { pelukan = 0, calendario } = trail();
    window.history.pushState({ pelukan: pelukan + 1, calendario: step === 2 ? pelukan : calendario }, '', `/reservar?paso=${next}`);
  };

  // Alguien tomó la hora elegida, o ya pasó. Se vuelve al calendario que ya estaba en el historial:
  // poner otro encima haría que el botón atrás pareciera no responder. `saving` evita confundir
  // la reserva propia, recién guardada, con una ajena.
  const lost = !!draft.time && !slotFree && !saving;
  useEffect(() => {
    if (!lost) return;
    setProblem(`Las ${draft.time} ya no están disponibles. Elige otra hora; tus datos siguen aquí.`);
    setDraft((d) => ({ ...d, time: '' }));
    if (requested < 3) return;
    const { pelukan = 0, calendario } = trail();
    if (calendario === undefined) window.history.replaceState({ pelukan }, '', '/reservar?paso=2');
    else window.history.go(calendario - pelukan);
  }, [lost]);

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
    // Cada pantalla parte arriba. Si el navegador repusiera el desplazamiento al volver, en un
    // celular chico el aviso de una hora perdida quedaría fuera de la vista.
    window.history.scrollRestoration = 'manual';
    window.addEventListener('popstate', leaveSuccess);
    return () => {
      window.history.scrollRestoration = 'auto';
      window.removeEventListener('popstate', leaveSuccess);
    };
  }, []);

  const back = () => (trail().pelukan ? window.history.back() : window.history.replaceState({ pelukan: 0 }, '', `/reservar?paso=${step - 1}`));

  // Si alguien vuelve atrás mientras se guarda, igual ve el éxito: la reserva existe.
  const confirm = async () => {
    const input = draft as NewBooking;
    setProblem('');
    setSaving(true);
    const error = await requestBooking(input);
    setSaving(false);
    window.scrollTo(0, 0); // Tanto el aviso como el éxito van arriba.
    if (error) return setProblem(error);
    setDone(input);
    setDraft({ ...EMPTY, ownerName: input.ownerName, phone: input.phone });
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
      <Top
        step={step}
        back={step > 1 ? (
          <button type="button" className="btn btn-line btn-icon" aria-label="Paso anterior" disabled={saving} onClick={back}>
            <Icon name="left" />
          </button>
        ) : (
          <Link href="/" className="btn btn-line btn-icon" aria-label="Volver al inicio">
            <Icon name="left" />
          </Link>
        )}
      />

      <div className={styles.layout}>
        <main className={styles.main}>
          <div className={styles.title}>
            <h1 ref={heading} tabIndex={-1}>{TITLES[step - 1]}</h1>
            {step > 1 && step < 4 && (
              <p className={styles.sofar}>
                {draft.serviceId && <ServiceIcon service={draft.serviceId} size={24} />}
                <span>{serviceName(draft.serviceId)}{step === 3 && when && ` · ${when}`}</span>
              </p>
            )}
          </div>

          {problem && step > 1 && <p className="alert" role="alert">{problem}</p>}

          <div key={step} className={styles.step}>
            {step === 1 && (
              <ul className={styles.services}>
                {services.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={draft.serviceId === s.id}
                      onClick={() => {
                        // Sin `set`, que borraría el aviso de una hora perdida antes de llegar al calendario.
                        setDraft((d) => ({ ...d, serviceId: s.id }));
                        go(slotFree ? 3 : 2);
                      }}
                    >
                      <ServiceIcon service={s.id} />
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
                <Actions note={slotFree ? when : 'Elige un día y una hora'} className={`${styles.pick} ${slotFree ? '' : styles.waiting}`}>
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
                  <Row label="Servicio" onEdit={() => go(1)}>
                    <span className={styles.sofar}>
                      {draft.serviceId && <ServiceIcon service={draft.serviceId} size={24} />}
                      {serviceName(draft.serviceId)}
                    </span>
                  </Row>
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
          {draft.serviceId && (
            <div className={styles.asideIcon}><ServiceIcon service={draft.serviceId} size={64} /></div>
          )}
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

function Actions({ note, className = '', children }: { note?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`${styles.actions} ${className}`}>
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
    <>
      <Top step={4} />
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
    </>
  );
}
