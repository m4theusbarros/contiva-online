import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
export type Appointment = Database['public']['Tables']['bs_appointments']['Row'];
export type Item = Database['public']['Tables']['bs_appointment_items']['Row'];
export const STATUS: Record<string,string> = { waiting:'Aguardando',in_progress:'Em atendimento',completed:'Concluído',cancelled:'Cancelado',no_show:'Não compareceu' };
export const METHODS = ['Pix','Dinheiro','Cartão de crédito','Cartão de débito','Outro'];
export const money = (v:number) => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const day = (at:string|Date=new Date()) => new Date(at).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
export const time = (at:string) => new Date(at).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
export const localInput = (at:string) => `${day(at)}T${time(at)}`;
export const appointmentTotal = (items:Pick<Item,'price'|'quantity'>[]) => items.reduce((n,i)=>n+Math.round(Number(i.price)*100)*i.quantity,0)/100;
export const commissionAmount = (amount:number,rate:number) => Math.round(amount*rate)/100;
export function overlaps(a:string,b:string,c:string,d:string) { return Date.parse(a)<Date.parse(d)&&Date.parse(b)>Date.parse(c); }
export function canTransition(from:string,to:string) { return from===to || from==='waiting'&&['in_progress','completed','cancelled','no_show'].includes(to) || from==='in_progress'&&['completed','cancelled'].includes(to) || from==='completed'&&to==='cancelled'; }
export function barberError(error:unknown) { const msg=error&&typeof error==='object'&&'message' in error?String(error.message):''; return msg.includes('schedule_conflict')?'Este profissional já tem um atendimento ou bloqueio nesse horário.':msg.includes('outside_hours')?'O horário está fora do funcionamento cadastrado.':msg.includes('insufficient_stock')?'Estoque insuficiente para concluir a venda.':msg.includes('invalid_duration')?'Adicione pelo menos um serviço com duração.':msg.includes('forbidden')?'Seu perfil não permite esta ação.':'Não foi possível salvar. Confira os campos e tente novamente.'; }
export const barberOptions = (org:string) => queryOptions({queryKey:['barbershop',org],queryFn:async()=>{
 const [company,role,clients,professionals,catalog,settings,clubs,members,rates] = await Promise.all([
 supabase.from('organizations').select('id,name,kind').eq('id',org).single(),supabase.rpc('org_role_of',{_org:org}),
 supabase.from('bs_clients').select('*').eq('org_id',org).order('name').order('id').limit(200),
 supabase.from('bs_professionals').select('*').eq('org_id',org).order('name').order('id').limit(100),
 supabase.from('bs_catalog').select('*').eq('org_id',org).order('name').order('id').limit(200),
 supabase.from('bs_settings').select('*').eq('org_id',org).maybeSingle(),
 supabase.from('bs_club_plans').select('*').eq('org_id',org).order('name').limit(100),
 supabase.from('bs_club_members').select('*').eq('org_id',org).order('starts_on',{ascending:false}).order('id').limit(100),
 supabase.from('bs_commission_rates').select('*').eq('org_id',org)]);
 for(const r of [company,role,clients,professionals,catalog,settings,clubs,members,rates]) if(r.error)throw r.error;
 if(company.data?.kind!=='barbershop'||!role.data)throw new Error('forbidden');
 return {name:company.data.name,role:role.data,clients:clients.data??[],professionals:professionals.data??[],catalog:catalog.data??[],settings:settings.data,clubs:clubs.data??[],members:members.data??[],rates:rates.data??[]};
}});
export type BarberData = Awaited<ReturnType<NonNullable<ReturnType<typeof barberOptions>['queryFn']>>>;
