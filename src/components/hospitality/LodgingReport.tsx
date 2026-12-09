import { ReportBuilder } from "@/components/ReportBuilder";
import type { GoalExtra } from "@/components/Goals";
import { shiftMonth, type TrendEvent } from "@/lib/business-trends";
import { lodgingByMonth, lodgingKpis } from "@/lib/hosp-performance";
import { money, percent } from "@/lib/report-content";
import type { Res } from "@/lib/hosp";
import type { ReportSection } from "@/lib/report-pdf";

type Stay = Res & { room_id: string };
const addDays = (s: string, n: number) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const tag = (m: string) => `${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`;

export function LodgingReport({ org, name, res, rooms, events, extra }: { org: string; name: string; res: Stay[]; rooms: number; events: TrendEvent[]; extra: GoalExtra }) {
  const buildExtra = (key: string, from: string, to: string, today: string): ReportSection[] => {
    if (key !== "ocupacao") return [];
    const cur = today.slice(0, 7), k = lodgingKpis(res, rooms, from, addDays(to, 1)), months = lodgingByMonth(res, rooms, shiftMonth(cur, -11), cur, today);
    const forecast = lodgingByMonth(res, rooms, cur, shiftMonth(cur, 3), today).map((m, i) => i === 0 ? { ...m, ...lodgingKpis(res, rooms, today, `${shiftMonth(cur, 1)}-01`) } : m);
    return [
      { kind: "cards", title: "Taxa de ocupação, ADR e RevPAR", note: "Calculados pelas diárias das reservas não canceladas; consumo e extras não entram.", items: [{ label: "Taxa de ocupação", value: percent(k.occupancy * 100), note: `${k.nightsSold} de ${k.available} diárias` }, { label: "Diária média (ADR)", value: money(k.adr), note: "Receita ÷ diárias vendidas" }, { label: "Receita por quarto disponível (RevPAR)", value: money(k.revpar), note: "Receita ÷ quartos disponíveis" }, { label: "Receita de hospedagem", value: money(k.roomRevenue), note: `${rooms} quarto(s) cadastrado(s)` }] },
      { kind: "bars", title: "Evolução mensal da ocupação (%)", note: "Barra clara: mês em andamento, já com as reservas marcadas.", format: n => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`, empty: "Ainda não há reservas registradas.", data: months.map(m => ({ label: tag(m.month), value: m.known ? Math.round(m.occupancy * 1000) / 10 : null, light: m.partial })) },
      { kind: "table", title: "Ocupação mês a mês", head: ["Mês", "Ocupados", "Disponíveis", "Ocupação", "ADR", "RevPAR"], empty: "Ainda não há reservas registradas.", rows: months.filter(m => m.known).map(m => [`${tag(m.month)}${m.partial ? " (em andamento)" : ""}`, String(m.nightsSold), String(m.available), percent(m.occupancy * 100), money(m.adr), money(m.revpar)]) },
      { kind: "table", title: "Previsão de ocupação", note: "Com base nas reservas já cadastradas a partir da data de geração.", head: ["Período", "Diárias reservadas", "Disponíveis", "Ocupação prevista", "Receita prevista"], rows: forecast.map((m, i) => [i === 0 ? "Restante deste mês" : tag(m.month), String(m.nightsSold), String(m.available), percent(m.occupancy * 100), money(m.roomRevenue)]) },
    ];
  };
  return <ReportBuilder org={org} service="hospitality" name={name} countLabel="Reservas" events={events} goalExtra={extra} extraOptions={[{ key: "ocupacao", label: "Taxa de ocupação, ADR e RevPAR" }]} buildExtra={buildExtra} />;
}
