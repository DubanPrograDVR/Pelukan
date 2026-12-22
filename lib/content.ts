// Contenido del negocio. Dirección, teléfono y redes salen del Instagram;
// los servicios son de ejemplo hasta que el negocio los confirme.
import type { ServiceId, Size } from './types.ts';

export const business = {
  owner: 'Claudia Oyarce González',
  address: 'Villa Bicentenario, Pasaje 2 #2152',
  city: 'Molina, Región del Maule',
  phone: '+56 9 7952 8864',
  whatsapp: '56979528864',
  instagram: 'https://www.instagram.com/pelukan_molina/',
  maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Villa Bicentenario Pasaje 2 2152, Molina, Chile')}`,
};

export const whatsappLink = (text: string, phone = business.whatsapp) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

export const services: { id: ServiceId; name: string; detail: string }[] = [
  { id: 'completo', name: 'Baño y corte', detail: 'El servicio completo: baño, secado, corte, uñas y oídos.' },
  { id: 'bano', name: 'Baño y secado', detail: 'Para refrescar el pelaje sin cortar: baño, secado y cepillado.' },
  { id: 'corte', name: 'Corte de pelo', detail: 'A máquina o tijera, con el largo que prefieras.' },
  { id: 'higiene', name: 'Uñas y oídos', detail: 'Una visita corta: corte de uñas y limpieza de oídos.' },
];

export const serviceName = (id: ServiceId | '') => services.find((s) => s.id === id)?.name ?? '';

export const sizes: { id: Size; name: string; detail: string }[] = [
  { id: 'pequeno', name: 'Pequeño', detail: 'hasta 10 kg' },
  { id: 'mediano', name: 'Mediano', detail: '10 a 25 kg' },
  { id: 'grande', name: 'Grande', detail: '25 a 45 kg' },
  { id: 'gigante', name: 'Gigante', detail: 'más de 45 kg' },
];

export const sizeName = (id: Size | '') => sizes.find((s) => s.id === id)?.name ?? '';

export const breeds = [
  'Mestizo', 'Poodle', 'Shih Tzu', 'Maltés', 'Yorkshire', 'Bichón frisé', 'Cocker spaniel', 'Schnauzer',
  'Chihuahua', 'Pug', 'Dachshund', 'Beagle', 'Border collie', 'Golden retriever', 'Labrador', 'Pastor alemán', 'Husky',
];

export type Photo = { src: string; name: string };
const photo = (file: string, name: string): Photo => ({ src: `/fotos/${file}.jpg`, name });

export const gallery: Photo[] = [
  photo('real-07', 'Teo'), photo('real-10', 'Kira'), photo('real-18', 'Odi'), photo('real-01', 'Atenea'),
  photo('real-16', 'Estrella'), photo('real-13', 'Marly'), photo('real-21', 'Nieves'), photo('real-14', 'Poppy'),
  photo('real-11', 'Bob'), photo('real-24', 'Coca'), photo('real-04', 'Kuki'), photo('real-03', 'Pelusa'),
  photo('real-08', 'Icalma'), photo('real-12', 'Matilde'), photo('real-05', 'Saki'), photo('real-09', 'Oso'),
  photo('real-15', 'Tobby'), photo('real-22', 'Luna'),
];

export const portraits: Photo[] = [
  photo('postal-07', 'Teddy'), photo('postal-05', 'Susy'), photo('octubre-02', ''), photo('postal-01', 'Atenea'),
  photo('octubre-01', ''), photo('postal-06', 'Nieves'), photo('postal-03', 'Oso'), photo('octubre-04', ''),
  photo('postal-02', 'Saki'), photo('octubre-03', ''), photo('postal-04', 'Marly'),
];

/** Agregar aquí pares reales para que aparezca la sección «Antes y después». */
export const beforeAfter: { name: string; before: string; after: string }[] = [];
