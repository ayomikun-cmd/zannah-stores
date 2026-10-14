import{lagosDay}from'./report-data.js';
export function profitReport(orders,expenses,{from='',to=''}={}){
 const within=d=>d&&(!from||d>=from)&&(!to||d<=to),round=n=>Math.round(n*100)/100;
 const sales=orders.filter(o=>o.paymentStatus==='paid'&&o.status!=='cancelled'&&within(lagosDay(o.paidAt))),spend=expenses.filter(e=>!e.voided&&within(e.date));let productRevenue=0,deliveryRevenue=0,knownCosts=0,missing=0;
 const rows=sales.map(o=>{let cost=0,unknown=false;for(const l of o.lines){const c=o.costLines?.find(c=>c.id===l.id)?.unitCost;if(c==null||!Number.isFinite(c)){unknown=true;missing++}else cost+=c*l.quantity}productRevenue+=o.subtotal;deliveryRevenue+=o.deliveryFee||0;knownCosts+=cost;return{order:o,cost:unknown?null:round(cost),margin:unknown?null:round(o.subtotal-cost)}});
 const expenseTotal=round(spend.reduce((s,e)=>s+e.amount,0));return{rows,expenses:spend,productRevenue:round(productRevenue),deliveryRevenue:round(deliveryRevenue),revenue:round(productRevenue+deliveryRevenue),knownCosts:round(knownCosts),missing,expenseTotal,grossProfit:missing?null:round(productRevenue-knownCosts),netProfit:missing?null:round(productRevenue+deliveryRevenue-knownCosts-expenseTotal),undated:orders.filter(o=>o.paymentStatus==='paid'&&o.status!=='cancelled'&&!lagosDay(o.paidAt)).length};
}
