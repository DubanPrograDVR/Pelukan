import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loading, Wizard } from './Wizard';

export const metadata: Metadata = { title: 'Reservar hora' };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Wizard />
    </Suspense>
  );
}
