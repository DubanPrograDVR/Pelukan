import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="wrap" style={{ display: 'grid', gap: '1rem', justifyItems: 'start', paddingBlock: '5rem' }}>
      <h1>Esta página se escapó del patio</h1>
      <p>La dirección no existe o cambió.</p>
      <Link href="/" className="btn">Volver al inicio</Link>
    </main>
  );
}
