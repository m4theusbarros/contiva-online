import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { bookingInfoSchema } from './barbershop-booking-schema';
import { getBarberBookingInfo } from './barbershop-booking.functions';
export type BookingInfo = z.infer<typeof bookingInfoSchema>;
export const bookingInfoOptions = (code: string) => queryOptions({ queryKey: ['barber-public-info', code], queryFn: () => getBarberBookingInfo({ data: { code } }), staleTime: 0 });
export function bookingSummary(info: BookingInfo, ids: string[]) {
 const services = info.services.filter(s => ids.includes(s.id));
 return { duration: services.reduce((n, s) => n + s.duration, 0), amount: services.reduce((n, s) => n + Math.round(s.price * 100), 0) / 100 };
}
export function bookingError(error: unknown) {
 const msg = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
 return msg.includes('slot_taken') ? 'Este horário não está mais disponível. Escolha outro horário.' : msg.includes('too_many') ? 'Este telefone já tem três reservas futuras. Entre em contato com a barbearia.' : msg.includes('invalid_input') ? 'Confira seu nome e telefone com DDD.' : 'Não foi possível reservar. Atualize os horários ou entre em contato com a barbearia.';
}
