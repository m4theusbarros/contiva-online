(function(root){
  function installments(total,count){const cents=Math.round(total*100),base=Math.floor(cents/count);return Array.from({length:count},(_,i)=>(base+(i<cents%count?1:0))/100);}
  function personalInvoice(purchases,month){return purchases.filter(p=>p.mes===month&&!p.casa).reduce((s,p)=>s+Math.round(p.valor*100),0)/100;}
  function remove(purchases,months,id){const purchase=purchases.find(p=>String(p.id)===String(id));if(!purchase)return purchases;for(const m of Object.values(months))m.itens=(m.itens||[]).filter(i=>String(i.cardPurchase)!==String(id));return purchases.filter(p=>String(p.id)!==String(id));}
  root.ContivaCard={installments,personalInvoice,remove};
})(globalThis);