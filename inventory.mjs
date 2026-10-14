const invalid=message=>Object.assign(Error(message),{status:400});
export function validateStock(value){if(value!==null&&(!Number.isInteger(value)||value<0||value>1000000))throw invalid('Stock must be a whole number of packs between 0 and 1,000,000.');return value}
export function reserveStock(store,order){
 const allocations=[];
 for(const line of order.lines){const p=store.product(line.id);if(!p||!p.active||p.stockStatus==='out')throw invalid('A selected product is no longer available.');if(p.stockQuantity!=null){if(p.stockQuantity<line.quantity)throw invalid(`${p.name}: only ${p.stockQuantity} packs remain. Please update your bag.`);store.saveProduct({...p,stockQuantity:p.stockQuantity-line.quantity});allocations.push({id:p.id,quantity:line.quantity})}}
 order.stockAllocations=allocations;order.stockReleased=false;
}
export function releaseStock(store,order){if(order.stockReleased)return;for(const line of order.stockAllocations||[]){const p=store.product(line.id);if(p?.stockQuantity!=null)store.saveProduct({...p,stockQuantity:p.stockQuantity+line.quantity})}order.stockReleased=true}
export function manualDelivery(km){if(typeof km!=='number'||!Number.isFinite(km)||km<0||km>1000)throw invalid('Enter a valid road distance between 0 and 1,000 km.');return Math.round(km*500)}
export const publicProduct=p=>{const{unitCost,...rest}=p;return{...rest,stockStatus:p.stockQuantity===0?'out':p.stockStatus}};
