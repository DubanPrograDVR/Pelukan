import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <main style={{ background: 'var(--celeste)' }}>
        <div className="wrap" style={{ display: 'grid', gap: '1rem', justifyItems: 'start', paddingBlock: '5rem 3rem' }}>
          <h1>Esta página se escapó del patio</h1>
          <p>La dirección no existe o cambió.</p>
          <Link href="/" className="btn">Volver al inicio</Link>
        </div>
      </main>
      <div className="comb-edge" />
    </>
  );
}
