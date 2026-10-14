import {products} from './public/catalog.js';
export function calculateItems(items){
 if(!Array.isArray(items)||items.length<1||items.length>100)throw Error('Your bag must contain between 1 and 100 product lines.');
 const seen=new Set();let subtotal=0;
 const lines=items.map(({id,quantity})=>{const p=products.find(p=>p.id===id);if(!p||p.price===null)throw Error('A selected product requires a price quote.');if(seen.has(id)||!Number.isInteger(quantity)||quantity<1||quantity>999)throw Error('Invalid pack quantity.');seen.add(id);subtotal+=p.price*quantity;return{id,name:p.name,quantity,unitPrice:p.price,unit:'Pack'}});
 return{lines,subtotal};
}
export function deliveryFee(meters,base,perKm,maxKm){if(![meters,base,perKm,maxKm].every(Number.isFinite)||meters<0||base<0||perKm<0||maxKm<=0)throw Error('Delivery rates are not configured.');if(meters/1000>maxKm)throw Error('This address is outside our automatic delivery area. Please request a delivery quote.');return Math.round(base+meters/1000*perKm)}
