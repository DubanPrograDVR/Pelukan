'use client';

import { useId } from 'react';
import type { ClientErrors } from '@/lib/actions';
import { breeds, sizes } from '@/lib/content';
import type { ClientData } from '@/lib/types';
import styles from './ClientFields.module.css';

/** Quita el +56 9 si lo escriben o pegan de todos modos. */
function localDigits(value: string) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('569') && digits.length >= 11) digits = digits.slice(3);
  else if (digits.startsWith('9') && digits.length === 9) digits = digits.slice(1);
  return digits.slice(0, 8);
}

/** `staff`: quien escribe es la encargada, no la persona dueña del perro. */
type Props = { value: ClientData; errors: ClientErrors; onChange: (patch: Partial<ClientData>) => void; staff?: boolean };

export function ClientFields({ value, errors, onChange, staff }: Props) {
  const id = useId();
  const text = (key: 'ownerName' | 'petName' | 'breed', label: string, extra: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field">
      <label htmlFor={`${id}${key}`}>{label}</label>
      <input
        id={`${id}${key}`}
        className="input"
        value={value[key]}
        maxLength={60}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `${id}${key}e` : undefined}
        onChange={(e) => onChange({ [key]: e.target.value })}
        {...extra}
      />
      {errors[key] && <p className="error" id={`${id}${key}e`}>{errors[key]}</p>}
    </div>
  );

  return (
    <div className={styles.root}>
    <div className={styles.fields}>
      {text('ownerName', staff ? 'Nombre del cliente' : 'Tu nombre', { autoComplete: staff ? 'off' : 'name', autoCapitalize: 'words' })}

      <div className="field">
        <label htmlFor={`${id}phone`}>{staff ? 'Teléfono' : 'Tu WhatsApp'}</label>
        <div className={styles.phone}>
          <span aria-hidden="true">+56 9</span>
          <input
            id={`${id}phone`}
            className="input"
            type="tel"
            inputMode="numeric"
            autoComplete={staff ? 'off' : 'tel-national'}
            placeholder="1234 5678"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? `${id}phonee` : `${id}phoneh`}
            value={value.phone.replace(/^(\d{4})(?=\d)/, '$1 ')}
            onChange={(e) => onChange({ phone: localDigits(e.target.value) })}
          />
        </div>
        {errors.phone ? (
          <p className="error" id={`${id}phonee`}>{errors.phone}</p>
        ) : (
          <p className="hint" id={`${id}phoneh`}>Los 8 números después del +56 9.</p>
        )}
      </div>

      {text('petName', staff ? 'Nombre del perro' : 'Nombre de tu perro', { autoCapitalize: 'words' })}
      {text('breed', staff ? 'Raza (opcional)' : 'Raza (si la sabes)', { list: `${id}razas`, placeholder: 'Ej.: Poodle o mestizo' })}
      <datalist id={`${id}razas`}>
        {breeds.map((b) => <option key={b} value={b} />)}
      </datalist>

      <fieldset className={`field ${styles.wide}`} aria-describedby={errors.size ? `${id}sizee` : undefined}>
        <legend className="label">Tamaño</legend>
        <div className={styles.sizes}>
          {sizes.map((s) => (
            <label key={s.id} className={styles.size}>
              <input
                type="radio"
                name={`${id}size`}
                checked={value.size === s.id}
                aria-invalid={!!errors.size}
                onChange={() => onChange({ size: s.id })}
              />
              <strong>{s.name}</strong>
              <span>{s.detail}</span>
            </label>
          ))}
        </div>
        {errors.size && <p className="error" id={`${id}sizee`}>{errors.size}</p>}
      </fieldset>

      <div className={`field ${styles.wide}`}>
        <label htmlFor={`${id}notes`}>{staff ? 'Observaciones (opcional)' : '¿Algo que debamos saber? (opcional)'}</label>
        <textarea
          id={`${id}notes`}
          className="input"
          maxLength={300}
          placeholder="Nudos, alergias, si le asusta el secador…"
          value={value.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
        />
      </div>
    </div>
    </div>
  );
}
