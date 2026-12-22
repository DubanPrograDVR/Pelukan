'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import type { Photo } from '@/lib/content';
import styles from './PortraitTrain.module.css';

export function PortraitTrain({ photos }: { photos: Photo[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const sequence = useRef<HTMLUListElement>(null);
  const id = useId();
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setPlaying(!motion.matches);
    syncMotion();
    motion.addEventListener('change', syncMotion);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (rail.current) observer.observe(rail.current);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', syncMotion);
    };
  }, []);

  useEffect(() => {
    const track = rail.current;
    const list = sequence.current;
    if (!track || !list || !playing || !visible || hovered) return;
    let position = track.scrollLeft;
    let previous: number | undefined;
    let frame: number;
    const advance = (now: number) => {
      const elapsed = previous === undefined ? 0 : Math.min(now - previous, 50);
      previous = now;
      // Keep the fractional position: scrollLeft can round to a whole pixel.
      position = (position + elapsed * 0.032) % list.offsetWidth;
      track.scrollLeft = position;
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible, hovered]);

  function move(direction: number) {
    const track = rail.current;
    const list = sequence.current;
    if (!track || !list || !photos.length) return;
    setPlaying(false);
    const stride = list.getBoundingClientRect().width / photos.length;
    const current = track.scrollLeft / stride;
    const next = direction > 0 ? Math.floor(current + 0.01) + 1 : Math.ceil(current - 0.01) - 1;
    // At either end, change copies before scrolling to the neighboring portrait.
    if (next < 0) track.scrollLeft += list.offsetWidth;
    if (next > photos.length) track.scrollLeft -= list.offsetWidth;
    const target = next < 0 ? next + photos.length : next > photos.length ? next - photos.length : next;
    track.scrollTo({ left: target * stride, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return (
    <div>
      <div ref={rail} id={id} className={styles.rail} role="region" aria-label="Retratos de temporada" tabIndex={0}
        onPointerEnter={(event) => setHovered(event.pointerType === 'mouse')}
        onPointerLeave={() => setHovered(false)} onPointerDown={() => setPlaying(false)}
        onWheel={(event) => { if (event.deltaX || event.shiftKey) setPlaying(false); }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }}>
        {[false, true].map((copy) => (
          <ul key={String(copy)} ref={copy ? undefined : sequence} aria-hidden={copy || undefined} className={styles.sequence}>
            {photos.map((photo) => (
              <li key={photo.src}>
                <Image src={photo.src} alt={copy ? '' : photo.name ? `Retrato de ${photo.name}` : 'Retrato de temporada de octubre'}
                  fill sizes="(min-width: 64rem) 17rem, (min-width: 40rem) 32vw, 74vw" />
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div className={styles.controls}>
        <button type="button" aria-controls={id} onClick={() => setPlaying(!playing)}>
          {playing ? 'Pausar carrusel' : 'Reproducir carrusel'}
        </button>
        <button type="button" aria-label="Retrato anterior" aria-controls={id} onClick={() => move(-1)}><Icon name="left" /></button>
        <button type="button" aria-label="Retrato siguiente" aria-controls={id} onClick={() => move(1)}><Icon name="right" /></button>
      </div>
    </div>
  );
}
