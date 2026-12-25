/** Per-member permissions: they only narrow what the member's role already allows. */
export type Action = "view" | "create" | "edit" | "delete";
export type AreaPerm = Record<Action, boolean>;
export type Perms = Record<string, AreaPerm>;
export type PermRow = { area: string; can_view: boolean; can_create: boolean; can_edit: boolean; can_delete: boolean };
export type Service = "hospitality" | "restaurant" | "barbershop";
export type Area = { id: string; label: string; hint: string; viewOnly?: boolean };

export const ACTIONS: readonly (readonly [Action, string])[] = [["view", "Ver"], ["create", "Criar"], ["edit", "Editar"], ["delete", "Excluir"]];
const SHARED: Area[] = [
  { id: "financeiro", label: "Financeiro", hint: "Recebimentos, contas, caixa e colaboradores" },
  { id: "metas", label: "Metas", hint: "Metas mensais e anuais" },
  { id: "relatorios", label: "Relatórios e indicadores", hint: "Relatórios, indicadores e PDFs", viewOnly: true },
];
export const AREAS: Record<Service, Area[]> = {
  barbershop: [{ id: "agenda", label: "Agenda e atendimentos", hint: "Agendar, chamar e cancelar" }, { id: "clientes", label: "Clientes", hint: "Cadastro de clientes" }, { id: "servicos", label: "Serviços e produtos", hint: "Catálogo e estoque" }, { id: "profissionais", label: "Profissionais", hint: "Cadastros dos profissionais" }, { id: "clube", label: "Clube", hint: "Planos e vínculos manuais" }, ...SHARED],
  hospitality: [
    { id: "reservas", label: "Reservas e check-in", hint: "Reservas, check-in, consumos e café da manhã" },
    { id: "quartos", label: "Quartos", hint: "Quartos, situação e tarifas" },
    { id: "hospedes", label: "Hóspedes", hint: "Cadastros, acompanhantes e documentos" },
    { id: "limpeza", label: "Limpeza e manutenção", hint: "Tarefas dos quartos" },
    ...SHARED,
  ],
  restaurant: [
    { id: "pedidos", label: "Pedidos", hint: "Abrir, alterar e fechar pedidos" },
    { id: "cardapio", label: "Cardápio e mesas", hint: "Produtos, fichas técnicas e mesas" },
    { id: "estoque", label: "Estoque", hint: "Insumos, entradas, perdas e fornecedores" },
    ...SHARED,
  ],
};
export const FULL: AreaPerm = { view: true, create: true, edit: true, delete: true };

export function permsFromRows(rows: PermRow[]): Perms {
  const out: Perms = {};
  for (const r of rows) out[r.area] = { view: r.can_view, create: r.can_view && r.can_create, edit: r.can_view && r.can_edit, delete: r.can_view && r.can_delete };
  return out;
}
/** No saved row means the role decides; hiding an area also blocks every change in it. */
export function can(perms: Perms | undefined, area: string, action: Action = "view"): boolean {
  const p = perms?.[area];
  if (!p) return true;
  return p.view && p[action];
}
/** Turning "Ver" off clears the other actions; turning any action on brings "Ver" back. */
export function togglePerm(p: AreaPerm, action: Action, value: boolean): AreaPerm {
  if (action === "view") return value ? { ...p, view: true } : { view: false, create: false, edit: false, delete: false };
  return { ...p, [action]: value, view: value ? true : p.view };
}
export const isRestricted = (p: AreaPerm | undefined) => !!p && !(p.view && p.create && p.edit && p.delete);
export function permsSummary(perms: Perms, areas: Area[]): string {
  const hidden = areas.filter(a => perms[a.id] && !perms[a.id]!.view).length;
  const limited = areas.filter(a => isRestricted(perms[a.id]) && perms[a.id]!.view && !a.viewOnly).length;
  if (!hidden && !limited) return "Acesso completo do perfil";
  return [hidden ? `${hidden} área(s) oculta(s)` : "", limited ? `${limited} com restrição` : ""].filter(Boolean).join(" · ");
}
