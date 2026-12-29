import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { BarberData } from '@/lib/barbershop';
export function BookingLink({ org, data }: { org: string; data: BarberData }) {
 const qc = useQueryClient(); const enabled = data.settings?.booking_enabled ?? false; const code = data.settings?.booking_code;
 const toggle = useMutation({ mutationFn: async () => { const r = await supabase.rpc('bs_booking_link', { _org: org, _enabled: !enabled }); if (r.error) throw r.error; return r.data; }, onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['barbershop', org] }); toast.success(enabled ? 'Agendamento público desativado.' : 'Link de agendamento ativado.'); }, onError: () => toast.error('Não foi possível alterar o link. Confira suas permissões.') });
 if (!['owner', 'manager'].includes(data.role)) return null;
 const url = code ? `https://contiva.online/agendar/${code}` : '';
 return <section className="mb-6 max-w-3xl space-y-4 rounded-xl border border-border bg-card p-6"><div><h2 className="text-lg font-semibold">Agendamento pelo link público</h2><p className="mt-2 text-sm text-muted-foreground">Clientes escolhem serviços, profissional e somente horários livres. As reservas entram diretamente em Agenda e Atendimentos, como Aguardando.</p><p className="mt-2 text-sm text-muted-foreground">Ao ativar, o link mostra nome, endereço, telefone, serviços e profissionais da barbearia. Dados de clientes e detalhes da agenda não são públicos.</p></div><Button type="button" variant={enabled ? 'outline' : 'default'} disabled={toggle.isPending} onClick={() => toggle.mutate()}>{toggle.isPending ? 'Salvando…' : enabled ? 'Desativar agendamento público' : 'Ativar agendamento público'}</Button>{enabled && code && <div className="space-y-3"><label className="grid gap-2 text-sm font-medium">Link para seus clientes<Input readOnly value={url}/></label><div className="flex flex-wrap gap-3"><Button type="button" variant="outline" onClick={() => { void navigator.clipboard.writeText(url).then(() => toast.success('Link copiado.')).catch(() => toast.error('Selecione e copie o link acima.')); }}>Copiar link</Button><Button variant="outline" asChild><Link to="/agendar/$code" params={{ code }} target="_blank">Abrir página de agendamento</Link></Button></div><p className="text-xs text-muted-foreground">O link usa o endereço publicado contiva.online. Novas alterações aparecem após publicar.</p></div>}</section>;
}
