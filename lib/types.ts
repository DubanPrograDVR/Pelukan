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
export type Booking = NewBooking & { id: string; status: BookingStatus; createdAt: string };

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

export type DB = { settings: Settings; overrides: Record<string, DayOverride>; bookings: Booking[] };

export type SlotState = 'disponible' | 'reservado' | 'bloqueado' | 'pasado';
export type Slot = { time: string; state: SlotState; booking?: Booking };
export type Now = { date: string; time: string };
