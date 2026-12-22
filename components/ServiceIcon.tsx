import type { ReactNode } from 'react';
import type { ServiceId } from '@/lib/types';

const drawings = {
  completo: <>
    <path d="M3 18h26l-2 6a4 4 0 0 1-4 3H9a4 4 0 0 1-4-3z" fill="var(--celeste)" />
    <path d="m8 27-1 2m17-2 1 2M13 15l11-12m-7 9 6 3" />
    <circle cx="11" cy="8" r="3" /><circle cx="10" cy="15" r="2.5" /><path d="m13.5 9.5 3.5 2.5" />
  </>,
  bano: <>
    <path d="m11 17 3 10a2 2 0 0 1-2 2h-2l-3-12" />
    <path d="M10 6c4 0 7 2 12 2v8c-5 0-8 3-12 3a6.5 6.5 0 0 1 0-13Z" fill="var(--celeste)" />
    <circle cx="10" cy="12.5" r="2.5" /><path d="m26 8 3-1m-3 5h4m-4 4 3 1" />
  </>,
  corte: <>
    <circle cx="8" cy="24" r="4" fill="var(--celeste)" /><circle cx="23" cy="24" r="4" fill="var(--celeste)" />
    <path d="M10.5 21 24 4c0 4-2 8-5 11M20.5 21 7 4c0 4 2 8 5 11" />
  </>,
  higiene: <>
    <path d="M7 21c2-2 3-7 7-7s5 5 7 7c3 4 0 8-4 6-2-1-4-1-6 0-4 2-7-2-4-6Z" fill="var(--celeste)" />
    <ellipse cx="5" cy="15" rx="2" ry="3" transform="rotate(-24 5 15)" />
    <ellipse cx="10" cy="8.5" rx="2" ry="3" /><ellipse cx="17" cy="8.5" rx="2" ry="3" />
    <path d="m25 9 1.4 3.6L30 14l-3.6 1.4L25 19l-1.4-3.6L20 14l3.6-1.4z" />
  </>,
} satisfies Record<ServiceId, ReactNode>;

export function ServiceIcon({ service, size = 32 }: { service: ServiceId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {drawings[service]}
    </svg>
  );
}
