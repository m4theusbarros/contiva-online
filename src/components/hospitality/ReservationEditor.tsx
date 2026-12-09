import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { brl, resTotal, roomLabel, stayValid } from "@/lib/hosp";
import { Trash2 } from "lucide-react";
import { canEditReservation, canRemoveReservation } from "@/lib/reservation-actions";
import { can } from "@/lib/permissions";
import { useMyPerms } from "@/lib/use-permissions";

type Reservation = Database["public"]["Tables"]["hosp_reservations"]["Row"];
type Room = Pick<Database["public"]["Tables"]["hosp_rooms"]["Row"], "id" | "name" | "number" | "max_guests">;
type Props = { reservation: Reservation; rooms: Room[]; guestName: string; org: string; role: string | null; onClose: () => void; onSaved: () => void };

export function ReservationEditor({ reservation: r, rooms, guestName, org, role, onClose, onSaved }: Props) {
  const [form, setForm] = useState({ room_id: r.room_id, check_in: r.check_in, check_out: r.check_out, check_in_time: r.check_in_time.slice(0, 5), check_out_time: r.check_out_time.slice(0, 5), adults: r.adults, children: r.children, daily_rate: Number(r.daily_rate), discount: Number(r.discount), fees: Number(r.fees), payment_method: r.payment_method, notes: r.notes });
  const [busy, setBusy] = useState(false);
  const started = r.status !== "booked";
  const [refund, setRefund] = useState(started);
  const perms = useMyPerms(org);
  const editable = canEditReservation(role, r.status) && can(perms, "reservas", "edit");
  const removable = canRemoveReservation(role, r.status) && can(perms, "reservas", "delete") && can(perms, "reservas", "edit");
  const canPrice = role === "owner" || role === "manager";
  const remove = async () => {
    if (busy || !removable || !window.confirm(`Excluir esta reserva${started ? ", mesmo depois do check-in" : ""}? Ela sairá do calendário e ficará cancelada no histórico. ${refund ? "Os pagamentos recebidos serão estornados e sairão do caixa." : "Os pagamentos recebidos continuarão no caixa."}`)) return;
    setBusy(true);
    try {
      const result = await supabase.rpc("hosp_remove_reservation", { _reservation: r.id, _refund: refund });
      if (result.error) { toast.error("Não foi possível excluir. Confira seu acesso e atualize a página."); return; }
      toast.success(refund ? "Reserva excluída e pagamentos estornados." : "Reserva excluída; histórico preservado."); onSaved(); onClose();
    } catch { toast.error("Não foi possível excluir. Tente novamente."); }
    finally { setBusy(false); }
  };
  const save = async () => {
    if (busy || !editable) return;
    const room = rooms.find(x => x.id === form.room_id);
    if (!stayValid(form)) { toast.error("A saída deve ser depois da entrada, incluindo os horários."); return; }
    if (!Number.isInteger(form.adults) || form.adults < 1 || !Number.isInteger(form.children) || form.children < 0 || !room || form.adults + form.children > room.max_guests) { toast.error("Confira a quantidade de hóspedes e a capacidade do quarto."); return; }
    if ([form.daily_rate, form.discount, form.fees].some(v => !Number.isFinite(v) || v < 0)) { toast.error("Confira os valores da reserva."); return; }
    setBusy(true);
    try {
      // Preserve persisted rates unless a permitted user explicitly changes them.
      const patch = { ...form, ...(canPrice ? {} : { daily_rate: Number(r.daily_rate), discount: Number(r.discount), fees: Number(r.fees) }) };
      let query = supabase.from("hosp_reservations").update(patch).eq("id", r.id).eq("org_id", org).eq("status", r.status);
      for (const key of ["room_id", "check_in", "check_out", "check_in_time", "check_out_time", "adults", "children", "daily_rate", "discount", "fees", "payment_method", "notes"] as const) query = query.eq(key, r[key]);
      const result = await query.select("id");
      if (result.error) {
        const text = result.error.message;
        toast.error(text.includes("hosp_no_overlap") || text.includes("overlap") ? "Esse quarto já está reservado ou bloqueado nesse período." : text.includes("price_forbidden") ? "Somente proprietário ou gerente pode ajustar valores." : "Não foi possível salvar. Confira seu acesso e os dados da reserva.");
        return;
      }
      if (!result.data?.length) { toast.error("A reserva mudou ou seu acesso não permite editar. Atualize e tente novamente."); return; }
      toast.success("Reserva atualizada."); onSaved(); onClose();
    } catch { toast.error("Não foi possível salvar. Tente novamente."); }
    finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Editar reserva</DialogTitle><DialogDescription>{guestName}</DialogDescription></DialogHeader>
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label className="grid gap-1 text-sm">Quarto<select aria-label="Quarto da reserva" className="h-10 min-w-0 rounded-md border border-input bg-background px-3" disabled={r.status !== "booked"} value={form.room_id} onChange={e => setForm({ ...form, room_id: e.target.value })}>{rooms.map(room => <option key={room.id} value={room.id}>{roomLabel(room)}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Forma de pagamento<Input maxLength={100} value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Entrada<Input required type="date" value={form.check_in} onChange={e => setForm({ ...form, check_in: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Saída<Input required type="date" value={form.check_out} onChange={e => setForm({ ...form, check_out: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Horário de entrada<Input required type="time" value={form.check_in_time} onChange={e => setForm({ ...form, check_in_time: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Horário de saída<Input required type="time" value={form.check_out_time} onChange={e => setForm({ ...form, check_out_time: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Adultos<Input required type="number" min="1" step="1" value={form.adults} onChange={e => setForm({ ...form, adults: Number(e.target.value) })} /></label>
      <label className="grid gap-1 text-sm">Crianças<Input required type="number" min="0" step="1" value={form.children} onChange={e => setForm({ ...form, children: Number(e.target.value) })} /></label>
      <label className="grid gap-1 text-sm">Diária (R$)<Input required readOnly={!canPrice} type="number" min="0" step="0.01" value={form.daily_rate} onChange={e => setForm({ ...form, daily_rate: Number(e.target.value) })} /></label>
      <label className="grid gap-1 text-sm">Desconto (R$)<Input required readOnly={!canPrice} type="number" min="0" step="0.01" value={form.discount} onChange={e => setForm({ ...form, discount: Number(e.target.value) })} /></label>
      <label className="grid gap-1 text-sm">Taxas adicionais (R$)<Input required readOnly={!canPrice} type="number" min="0" step="0.01" value={form.fees} onChange={e => setForm({ ...form, fees: Number(e.target.value) })} /></label>
      <label className="grid gap-1 text-sm sm:col-span-2">Observações<Input maxLength={2000} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
      <p className="font-semibold sm:col-span-2">Total da estadia: {brl(resTotal({ ...form, status: r.status }))}</p>
      {removable && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={refund} onChange={e => setRefund(e.target.checked)} />Ao excluir, estornar os pagamentos recebidos desta reserva</label>}
      <div className="flex flex-wrap gap-2 sm:col-span-2"><Button disabled={busy || !editable} type="submit">Salvar alterações</Button><Button disabled={busy} type="button" variant="outline" onClick={onClose}>Cancelar</Button>{removable && <Button disabled={busy} type="button" variant="destructive" onClick={() => void remove()}><Trash2 size={16} />Excluir reserva</Button>}</div>
    </form>
  </DialogContent></Dialog>;
}