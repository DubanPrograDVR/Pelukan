// El peine y la cara del logo original, redibujados en SVG para que se vean nítidos.
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="255 55 590 530" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <path fill="currentColor" stroke="none" d="M270 130c0-36 130-64 275-64s285 28 285 64v102a14 14 0 0 1-28 0v-82c-80-34-170-46-257-46s-177 12-247 46v82a14 14 0 0 1-28 0z" />
      <path strokeWidth="17" d="M322 140v98M359 130v108M396 124v114M433 120v118M470 118v120M507 117v121M545 117v121M582 117v121M619 118v120M656 121v117M693 126v112M730 134v104M765 144v94" />
      <path strokeWidth="30" d="M373 313v27c0 90 77 148 172 148s175-58 175-148v-27" />
      <rect x="465" y="303" width="160" height="53" rx="26" fill="currentColor" stroke="none" />
      <path strokeWidth="30" d="M545 350v180" />
      <path strokeWidth="28" d="M495 490v38c0 28 20 40 50 40s52-12 52-40v-38" />
    </svg>
  );
}

export function Logo() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', font: '700 1.5rem/1 var(--display)' }}>
      <LogoMark />
      Pelukán
    </span>
  );
}
