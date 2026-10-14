import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile}from'node:fs/promises';import{tmpdir}from'node:os';import{join}from'node:path';import{once}from'node:events';import{randomUUID}from'node:crypto';
test('guests can track their own order by reference and phone, and nobody else can',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'zannah-track-'));process.env.DATA_DIR=dir;process.env.PORT='0';const{server}=await import('./server.mjs');if(!server.listening)await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 const request=async(path,body,cookie)=>{const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});return{status:r.status,data:await r.json(),headers:r.headers,cookie:r.headers.get('set-cookie')?.split(';')[0]}};
 try{
  const token=(await readFile(join(dir,'admin-setup-token.txt'),'utf8')).trim();const admin=await request('/api/setup-admin',{token,name:'Test Admin',email:'admin@example.invalid',phone:'08000000001',password:'test-admin-long-password'});assert.equal(admin.status,201);
  const product={id:'track-product',name:'Track Water Pack',brand:'Test Brand',category:'Water',price:1700,unit:'Pack',packCount:12,size:'75cl',weightKg:9,image:'/assets/products/mr-v-pack.webp',images:[],stockStatus:'in',active:true,description:'',storage:'Cool dry place',bulkTiers:[]};assert.equal((await request('/api/admin/products',product,admin.cookie)).status,200);
  const placed=await request('/api/orders',{name:'Guest Tracker',phone:'0803 000 0099',fulfillment:'pickup',payment:'pickup',items:[{id:'track-product',quantity:2}],idempotencyKey:randomUUID()});assert.equal(placed.status,201,JSON.stringify(placed.data));
  const short=placed.data.reference.slice(0,11);
  const ok=await request('/api/track?reference='+encodeURIComponent(short)+'&phone='+encodeURIComponent('08030000099'));assert.equal(ok.status,200);assert.equal(ok.data.order.lines[0].quantity,2);assert.equal(ok.data.order.status,'pending');assert.equal(ok.data.order.phone,undefined);assert.equal(ok.data.order.address,undefined);
  assert.equal((await request('/api/track?reference='+short+'&phone=08030000011')).status,404);
  assert.equal((await request('/api/track?reference=ZS&phone=08030000099')).status,400);
  assert.equal((await request('/api/track?reference=ZS-00000000&phone=08030000099')).status,404);
  assert.ok(ok.headers.get('content-security-policy-report-only'));
 }finally{server.close()}
});
