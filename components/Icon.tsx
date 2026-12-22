const paths = {
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  check: 'M4 12.5l5 5L20 6.5',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  unlock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 016.8-1.200',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  edit: 'M4 20l1-4.500L16 4.500 19.500 8 8.500 19z',
  calendar: 'M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.010M4.500 12h.010M4.500 18h.010',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.500 2',
  whatsapp: 'M3.500 20.500l1.300-4.200A8.500 8.500 0 118 19.300zM8.800 8c-.700 1.500.200 3.400 1.800 5s3.500 2.400 5 1.700l.300-1.500-2.200-1.100-1 1c-1.200-.500-2.300-1.600-2.800-2.800l1-1L9.800 7.200z',
  instagram: 'M8 3.500h8A4.500 4.500 0 0120.500 8v8a4.500 4.500 0 01-4.500 4.500H8A4.500 4.500 0 013.500 16V8A4.500 4.500 0 018 3.500zM12 15.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM17 7h.010',
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
