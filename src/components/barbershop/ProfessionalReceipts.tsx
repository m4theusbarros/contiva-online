import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { day, money, time } from '@/lib/barbershop';
import { Button } from '@/components/ui/button';

type Total = { id: string; name: string; active: boolean; revenue: number; commission: number; attended: number; methods: { method: string; amount: number }[] };
type Receipt = { id: string; paid_at: string; amount: number; commission: number; commission_rate: number; method: string; items: string | null };
const PAGE = 50;

export function ProfessionalReceipts({ org, from, to }: { org: string; from: string; to: string }) {
  const [open, setOpen] = useState('');
  const totals = useQuery({
    queryKey: ['barber-professional-totals', org, from, to],
    queryFn: async () => {
      const r = await supabase.rpc('bs_professional_totals', { _org: org, _from: from, _to: to });
      if (r.error) throw r.error;
      return r.data as unknown as Total[];
    },
  });
  const selected = totals.data?.find((p) => p.id === open);
  return (
    <section aria-label="Recebimentos por profissional" className="rounded-xl border border-border bg-card p-5">
      <h3 className="font-semibold">Recebimentos por profissional</h3>
      <p className="mt-1 text-sm text-muted-foreground">Cada atendimento conta somente para quem atendeu. Pagamentos do Clube não entram nesta divisão.</p>
      {totals.isPending ? (
        <p className="py-6" role="status">Carregando profissionais…</p>
      ) : totals.isError ? (
        <p className="py-6" role="alert">Não foi possível separar os recebimentos deste período.</p>
      ) : totals.data.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">Cadastre os profissionais para ver os recebimentos de cada um.</p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {totals.data.map((p) => (
            <article key={p.id} aria-label={p.name} className={`flex flex-col rounded-xl border p-5 ${open === p.id ? 'border-primary' : 'border-border'}`}>
              <h4 className="truncate font-semibold">{p.name}{!p.active && <span className="font-normal text-muted-foreground"> · Inativo</span>}</h4>
              <p className="mt-3 text-2xl font-semibold">{money(p.revenue)}</p>
              <p className="text-xs text-muted-foreground">recebido em {p.attended} atendimento(s)</p>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Comissão do profissional</dt><dd className="font-medium">{money(p.commission)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Fica para a barbearia</dt><dd className="font-medium">{money(p.revenue - p.commission)}</dd></div>
                {p.methods.map((m) => <div key={m.method} className="flex justify-between gap-3 border-t border-border pt-2"><dt className="text-muted-foreground">{m.method}</dt><dd>{money(m.amount)}</dd></div>)}
              </dl>
              <div className="mt-auto pt-4"><Button size="sm" variant="outline" aria-expanded={open === p.id} disabled={!p.attended} onClick={() => setOpen(open === p.id ? '' : p.id)}>{open === p.id ? 'Fechar recebimentos' : 'Ver recebimentos'}</Button></div>
            </article>
          ))}
        </div>
      )}
      {selected && <ReceiptList key={`${selected.id}-${from}-${to}`} org={org} professional={selected} from={from} to={to} />}
    </section>
  );
}

function ReceiptList({ org, professional, from, to }: { org: string; professional: Total; from: string; to: string }) {
  const [page, setPage] = useState(0);
  const receipts = useQuery({
    queryKey: ['barber-professional-receipts', org, professional.id, from, to, page],
    queryFn: async () => {
      const r = await supabase.rpc('bs_professional_receipts', { _org: org, _professional: professional.id, _from: from, _to: to, _page: page });
      if (r.error) throw r.error;
      return r.data as unknown as Receipt[];
    },
  });
  return (
    <section aria-label={`Recebimentos de ${professional.name}`} className="mt-6 border-t border-border pt-5">
      <h4 className="font-semibold">Recebimentos de {professional.name}</h4>
      {receipts.isPending ? (
        <p className="py-4" role="status">Carregando recebimentos…</p>
      ) : receipts.isError ? (
        <p className="py-4" role="alert">Não foi possível carregar os recebimentos.</p>
      ) : (
        receipts.data.map((r) => (
          <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-border py-3">
            <div className="min-w-0"><p className="font-medium">{r.items ?? 'Atendimento'}</p><p className="text-xs text-muted-foreground">{day(r.paid_at).split('-').reverse().join('/')} às {time(r.paid_at)} · {r.method}</p></div>
            <div className="text-right"><strong>{money(r.amount)}</strong><p className="text-xs text-muted-foreground">Comissão {money(r.commission)}</p></div>
          </div>
        ))
      )}
      {professional.attended > PAGE && <div className="mt-4 flex justify-end gap-2"><Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</Button><Button variant="outline" size="sm" disabled={(page + 1) * PAGE >= professional.attended} onClick={() => setPage(page + 1)}>Próxima</Button></div>}
    </section>
  );
}
