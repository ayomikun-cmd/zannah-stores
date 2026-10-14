import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {products as seedProducts} from './public/catalog.js';
let photoOverrides={};try{photoOverrides=JSON.parse(readFileSync(new URL('./seed-photo-overrides.json',import.meta.url),'utf8'))}catch{}
export class Store {
 constructor(directory){mkdirSync(directory,{recursive:true});this.db=new DatabaseSync(resolve(directory,'store.sqlite'));this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,phone TEXT NOT NULL,address TEXT NOT NULL DEFAULT '',business TEXT NOT NULL DEFAULT '',salt TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('customer','admin')),created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS riders(id TEXT PRIMARY KEY,name TEXT NOT NULL,phone TEXT NOT NULL,vehicle TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,customer_id TEXT REFERENCES users(id),idempotency_key TEXT NOT NULL UNIQUE,data TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS enquiries(id TEXT PRIMARY KEY,data TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actor_id TEXT,action TEXT NOT NULL,details TEXT NOT NULL,created_at TEXT NOT NULL);
 `);
 if(!this.db.prepare('SELECT 1 FROM settings WHERE key=?').get('seeded')){const photos={'eva':'eva','mr-v':'mr-v-pack','cway':'cway','coke':'coke-pack','coke35':'coke-pack','pulpy-big':'pulpy','pulpy-small':'pulpy','nutrimilk':'nutrimilk','maca':'maca','fearless-big':'fearless','fearless-small':'fearless','bigi':'bigi','maltina-can':'maltina-can','maltina-pet':'maltina-pet','viju-yoghurt':'viju-yoghurt-plain','pepsi':'pepsi','predator':'predator','komando-small':'komando-small','komando-big':'komando-big','american60':'american-cola','american35':'american-cola','viju-wheat':'viju-wheat','lacasera':'lacasera'};this.transaction(()=>{for(const p of seedProducts)this.saveProduct({...p,image:photoOverrides[p.id]||(photos[p.id]?`/assets/products/${photos[p.id]}.webp`:''),images:p.id==='coke'?['/assets/products/coke-pack.webp','/assets/products/fanta-pack.webp','/assets/products/sprite.webp']:[],active:true,stockStatus:'confirm',description:'',storage:'Store in a cool, dry place away from direct sunlight. Check the packaging for expiry and refrigeration requirements.',bulkTiers:[],weightKg:null});this.setting('seeded',true);this.setting('promo',{active:false,title:'',message:'',code:'',startsAt:'',endsAt:''})})}
 }
 migrateOperations(){if(this.setting('operations-pack-update-20260928'))return;this.transaction(()=>{for(const p of this.products(true)){const counts={'maltina-can':24,'pulpy-big':6,'pulpy-small':12,'dudu-big':24,'dudu-small':24,bobo:24};this.saveProduct({...p,packCount:counts[p.id]||(seedProducts.some(s=>s.id===p.id)?12:p.packCount),category:p.id==='maca'?'Energy drinks':p.category,stockQuantity:p.stockQuantity??null,lowStockThreshold:p.lowStockThreshold??5})}this.setting('operations-pack-update-20260928',true)})}
 transaction(fn){this.db.exec('BEGIN IMMEDIATE');try{const result=fn();this.db.exec('COMMIT');return result}catch(e){this.db.exec('ROLLBACK');throw e}}
 setting(key,value){if(value===undefined){const row=this.db.prepare('SELECT value FROM settings WHERE key=?').get(key);return row?JSON.parse(row.value):null}this.db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));return value}
 products(all=false){return this.db.prepare('SELECT data FROM products').all().map(r=>JSON.parse(r.data)).filter(p=>all||p.active)}
 product(id){const row=this.db.prepare('SELECT data FROM products WHERE id=?').get(id);return row?JSON.parse(row.data):null}
 saveProduct(product){this.db.prepare('INSERT INTO products(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(product.id,JSON.stringify(product));return product}
 user(email){return this.db.prepare('SELECT * FROM users WHERE email=?').get(email)}
 userById(id){return this.db.prepare('SELECT * FROM users WHERE id=?').get(id)}
 addUser(u){this.db.prepare('INSERT INTO users(id,email,name,phone,salt,password_hash,role,created_at,address,business) VALUES(?,?,?,?,?,?,?,?,?,?)').run(u.id,u.email,u.name,u.phone,u.salt,u.password_hash,u.role,new Date().toISOString(),u.address||'',u.business||'');return this.userById(u.id)}
 profile(id,u){this.db.prepare('UPDATE users SET name=?,phone=?,address=?,business=? WHERE id=?').run(u.name,u.phone,u.address,u.business,id);return this.userById(id)}
 adminCount(){return this.db.prepare("SELECT count(*) AS total FROM users WHERE role='admin'").get().total}
 session(hash){return this.db.prepare('SELECT u.*,s.expires FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>?').get(hash,Date.now())}
 addSession(hash,id){this.db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());this.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash,id,Date.now()+8*3600000)}
 logout(hash){this.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash)}
 orders(userId=null){const rows=userId?this.db.prepare('SELECT data FROM orders WHERE customer_id=? ORDER BY created_at DESC').all(userId):this.db.prepare('SELECT data FROM orders ORDER BY created_at DESC').all();return rows.map(r=>JSON.parse(r.data))}
 order(id){const row=this.db.prepare('SELECT data FROM orders WHERE id=?').get(id);return row?JSON.parse(row.data):null}
 orderByKey(key){const row=this.db.prepare('SELECT data FROM orders WHERE idempotency_key=?').get(key);return row?JSON.parse(row.data):null}
 saveOrder(o,key){this.db.prepare('INSERT INTO orders(id,customer_id,idempotency_key,data,created_at) VALUES(?,?,?,?,?)').run(o.id,o.customerId,key,JSON.stringify(o),o.createdAt);return o}
 updateOrder(o){this.db.prepare('UPDATE orders SET data=? WHERE id=?').run(JSON.stringify(o),o.id);return o}
 riders(all=true){return this.db.prepare('SELECT * FROM riders ORDER BY name').all().filter(r=>all||r.active)}
 rider(id){return this.db.prepare('SELECT * FROM riders WHERE id=?').get(id)}
 saveRider(r){this.db.prepare('INSERT INTO riders(id,name,phone,vehicle,active) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,vehicle=excluded.vehicle,active=excluded.active').run(r.id,r.name,r.phone,r.vehicle,r.active?1:0);return this.rider(r.id)}
 audit(actor,action,details){this.db.prepare('INSERT INTO audit VALUES(?,?,?,?,?)').run(randomUUID(),actor,action,JSON.stringify(details),new Date().toISOString())}
 saveEnquiry(e){this.db.prepare('INSERT INTO enquiries VALUES(?,?,?)').run(e.id,JSON.stringify(e),e.createdAt);return e}
 enquiries(){return this.db.prepare('SELECT data FROM enquiries ORDER BY created_at DESC').all().map(r=>JSON.parse(r.data))}
 close(){this.db.close()}
}
