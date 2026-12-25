import {describe,it,expect} from 'vitest';
import {appointmentTotal,commissionAmount,overlaps,canTransition,day} from './barbershop';
describe('Barbearia',()=>{
 it('calcula itens em centavos',()=>expect(appointmentTotal([{price:29.99,quantity:3},{price:12.99,quantity:1}])).toBe(102.96));
 it('calcula comissão com arredondamento',()=>expect(commissionAmount(69.99,35)).toBe(24.5));
 it('permite horários consecutivos',()=>expect(overlaps('2026-12-24T10:00:00Z','2026-12-24T10:30:00Z','2026-12-24T10:30:00Z','2026-12-24T11:00:00Z')).toBe(false));
 it('identifica sobreposição',()=>expect(overlaps('2026-12-24T10:00:00Z','2026-12-24T10:30:00Z','2026-12-24T10:15:00Z','2026-12-24T11:00:00Z')).toBe(true));
 it('não reabre atendimento concluído',()=>expect(canTransition('completed','in_progress')).toBe(false));
 it('preserva cancelamento como final',()=>expect(canTransition('cancelled','completed')).toBe(false));
 it('usa o dia brasileiro nos recebimentos',()=>expect(day('2026-12-25T01:30:00Z')).toBe('2026-12-24'));
});
