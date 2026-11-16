import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {describe,it,expect} from 'vitest';
const ctx=vm.createContext({});vm.runInContext(readFileSync('public/financas/shared-card.js','utf8'),ctx);
const card=ctx["ContivaCard"] as {installments:(v:number,n:number)=>number[];personalInvoice:(p:unknown[],m:string)=>number;remove:(p:unknown[],m:Record<string,{itens:unknown[]}>,id:number)=>unknown[]};
describe('compras compartilhadas no cartão',()=>{
 it('R$100 em três parcelas preserva todos os centavos',()=>expect(Array.from(card.installments(100,3))).toEqual([33.34,33.33,33.33]));
 it('compra compartilhada não é cobrada duas vezes no gasto pessoal',()=>expect(card.personalInvoice([{mes:'2026-11',valor:100,casa:1},{mes:'2026-11',valor:40}], '2026-11')).toBe(40));
 it('excluir compra também retira sua divisão sem apagar outras contas',()=>{const m={'2026-11':{itens:[{cardPurchase:1},{id:2}]}};expect(card.remove([{id:1},{id:3}],m,1)).toEqual([{id:3}]);expect(m['2026-11'].itens).toEqual([{id:2}]);});
});