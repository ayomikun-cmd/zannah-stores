export const lagosDay=value=>{if(value==null||value==='')return '';const d=new Date(value);return Number.isFinite(d.getTime())?new Date(d.getTime()+3600000).toISOString().slice(0,10):''};
export function transactionReport(orders,filters={}){
 const query=(filters.search||'').trim().toLowerCase();
 const rows=orders.filter(o=>{
  const day=lagosDay(filters.basis==='payment'?o.paidAt:o.createdAt);
  return day&&(!filters.from||day>=filters.from)&&(!filters.to||day<=filters.to)&&(!filters.paymentStatus||o.paymentStatus===filters.paymentStatus)&&(!filters.method||o.payment===filters.method)&&(!filters.status||o.status===filters.status)&&(!query||[o.id,o.reference,o.name,o.phone,o.business].join(' ').toLowerCase().includes(query));
 }).sort((a,b)=>String(filters.basis==='payment'?b.paidAt:b.createdAt).localeCompare(String(filters.basis==='payment'?a.paidAt:a.createdAt)));
 const sum=(list,key)=>Math.round(list.reduce((s,o)=>s+(Number.isFinite(o[key])?o[key]:0),0)*100)/100;
 const paid=rows.filter(o=>o.paymentStatus==='paid'),unpaid=rows.filter(o=>o.paymentStatus!=='paid'&&o.status!=='cancelled'),active=rows.filter(o=>o.status!=='cancelled');
 return{rows,count:rows.length,paidCount:paid.length,received:sum(paid,'total'),outstanding:sum(unpaid.filter(o=>o.total!=null),'total'),unpriced:unpaid.filter(o=>o.total==null).length,cancelled:rows.filter(o=>o.status==='cancelled').length,productValue:sum(active,'subtotal'),deliveryValue:sum(active,'deliveryFee'),packs:active.reduce((n,o)=>n+o.lines.reduce((s,l)=>s+l.quantity,0),0),undatedPayments:orders.filter(o=>o.paymentStatus==='paid'&&!lagosDay(o.paidAt)).length};
}
const methods={cash:'Cash',transfer:'Bank transfer',pos:'POS',other:'Other',online:'Paystack',pickup:'Pay on pickup',quote:'Arranged with store'};
export const paymentLabel=value=>methods[value]||value;
// Prefix text cells that spreadsheets could otherwise interpret as formulas.
const cell=value=>{let s=String(value??'');if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export function reportCsv(rows){const heading=['Order reference','Order date (Lagos)','Payment date (Lagos)','Customer','Company','Phone','Order status','Payment status','Payment option','Products NGN','Delivery NGN','Total NGN','Packs'];const records=rows.map(o=>[o.reference||o.id,lagosDay(o.createdAt),lagosDay(o.paidAt),o.name,o.business,o.phone,o.status,o.paymentStatus,paymentLabel(o.payment),o.subtotal,o.deliveryFee,o.total,o.lines.reduce((s,l)=>s+l.quantity,0)]);return '\uFEFF'+[heading,...records].map(r=>r.map(cell).join(',')).join('\r\n');}
