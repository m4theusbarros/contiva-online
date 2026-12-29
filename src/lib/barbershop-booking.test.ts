import { describe, expect, it } from 'vitest';
import { bookingSummary, bookingError, type BookingInfo } from './barbershop-booking';
const info: BookingInfo = { name:'Teste', phone:'', address:'', opening_time:'08:00', closing_time:'18:00', working_days:[1], professionals:[], services:[{id:'a',name:'Corte',price:29.99,duration:30},{id:'b',name:'Barba',price:19.99,duration:20}] };
describe('Reserva pública', () => {
 it('soma preço e duração somente dos serviços escolhidos', () => expect(bookingSummary(info,['a','b'])).toEqual({amount:49.98,duration:50}));
 it('não cobra nem conta duas vezes um serviço', () => expect(bookingSummary(info,['b','b'])).toEqual({amount:19.99,duration:20}));
 it('não inclui serviços desconhecidos', () => expect(bookingSummary(info,['externo'])).toEqual({amount:0,duration:0}));
 it('orienta o cliente quando o horário foi ocupado', () => expect(bookingError({message:'slot_taken'})).toContain('Escolha outro horário'));
});
