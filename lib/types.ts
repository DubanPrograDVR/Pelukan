export type ServiceId = 'completo' | 'bano' | 'corte' | 'higiene';
export type Size = 'pequeno' | 'mediano' | 'grande' | 'gigante';
export type BookingStatus = 'pendiente' | 'confirmada' | 'finalizada' | 'cancelada';

export type ClientData = {
  ownerName: string;
  /** Los 8 dígitos que siguen a +56 9. */
  phone: string;
  petName: string;
  breed: string;
  size: Size | '';
  notes: string;
};

export type NewBooking = ClientData & { date: string; time: string; serviceId: ServiceId };
export type Booking = NewBooking & {
  id: string;
  status: BookingStatus;
  /** Minutos que ocupa. Queda fijo: cambiar la duración de los turnos no altera lo ya reservado. */
  duration: number;
  createdAt: string;
};

export type Settings = {
  /** Minutos que dura un turno. */
  duration: number;
  /** Días de atención, 0 = domingo. */
  workDays: number[];
  /** Horas habituales por día de la semana, índice 0 = domingo. */
  weekly: string[][];
};

/** Excepción de una fecha puntual sobre el horario habitual. */
export type DayOverride = { closed?: boolean; slots?: string[]; blocked?: string[] };

/** Lo único que el sitio público necesita de una reserva: nombres y teléfonos se quedan en el panel. */
export type Taken = Pick<Booking, 'date' | 'time' | 'duration' | 'status'>;
export type Agenda<B extends Taken = Taken> = {
  settings: Settings;
  overrides: Record<string, DayOverride>;
  bookings: B[];
};
export type DB = Agenda<Booking>;

/** `cruzado`: la hora existe, pero topa con una reserva de otra hora. */
export type SlotState = 'disponible' | 'reservado' | 'bloqueado' | 'cruzado' | 'pasado';
export type Slot<B = Booking> = { time: string; state: SlotState; booking?: B };
export type Now = { date: string; time: string };
