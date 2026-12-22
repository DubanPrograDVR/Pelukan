'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Dialog } from '@/components/Dialog';
import { Icon } from '@/components/Icon';
import type { Photo } from '@/lib/content';
import styles from './Gallery.module.css';

const FIRST = 8;

export function Gallery({ photos }: { photos: Photo[] }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const step = (n: number) => setOpen((i) => (i === null ? i : (i + n + photos.length) % photos.length));
  const current = open === null ? null : photos[open];

  return (
    <>
      <ul className={styles.grid}>
        {photos.slice(0, all ? photos.length : FIRST).map((photo, i) => (
          <li key={photo.src}>
            <button type="button" className={styles.photo} onClick={() => setOpen(i)} aria-label={`Ampliar la foto de ${photo.name}`}>
              <Image src={photo.src} alt={`${photo.name} recién peinado en la peluquería`} fill sizes="(min-width: 56rem) 25vw, 50vw" />
              <span className="tag">{photo.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!all && photos.length > FIRST && (
        <button type="button" className="btn btn-line" onClick={() => setAll(true)}>
          Ver {photos.length - FIRST} fotos más
        </button>
      )}

      {current && (
        <Dialog title={current.name} onClose={() => setOpen(null)}>
          <div
            className={styles.viewer}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') step(-1);
              if (e.key === 'ArrowRight') step(1);
            }}
          >
            <div className={styles.large}>
              <Image src={current.src} alt={`${current.name} recién peinado en la peluquería`} fill sizes="(min-width: 40rem) 36rem, 100vw" />
            </div>
            <div className={styles.arrows}>
              <button type="button" className="btn btn-line" onClick={() => step(-1)}>
                <Icon name="left" /> Anterior
              </button>
              <button type="button" className="btn btn-line" onClick={() => step(1)}>
                Siguiente <Icon name="right" />
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
