import {randomBytes,randomUUID,createHash,createPublicKey,verify,scryptSync,timingSafeEqual} from 'node:crypto';

const hash = value => createHash('sha256').update(value).digest('hex');
const random = () => randomBytes(32).toString('base64url');
const providers = {
 google:{authorize:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',keys:'https://www.googleapis.com/oauth2/v3/certs',issuers:['https://accounts.google.com','accounts.google.com']},
 apple:{authorize:'https://appleid.apple.com/auth/authorize',token:'https://appleid.apple.com/auth/token',keys:'https://appleid.apple.com/auth/keys',issuers:['https://appleid.apple.com']}
};
function failure(code='failed'){return Object.assign(Error('Social sign-in could not be completed.'),{socialCode:code,status:400})}
export class SocialAuth {
 constructor(store,{env=process.env,publicUrl='http://localhost:3000',fetch=globalThis.fetch}={}){
  this.store=store;this.db=store.db;this.env=env;this.url=new URL(publicUrl).origin;this.fetch=fetch;
  this.db.exec(`CREATE TABLE IF NOT EXISTS social_identities(provider TEXT NOT NULL,subject TEXT NOT NULL,user_id TEXT NOT NULL REFERENCES users(id),PRIMARY KEY(provider,subject));
   CREATE TABLE IF NOT EXISTS social_states(hash TEXT PRIMARY KEY,provider TEXT NOT NULL,binding TEXT NOT NULL,nonce TEXT NOT NULL,verifier TEXT NOT NULL,destination TEXT NOT NULL,expires INTEGER NOT NULL);`);
 }
 credentials(provider){const prefix=provider.toUpperCase();return{id:this.env[prefix+'_CLIENT_ID'],secret:this.env[prefix+'_CLIENT_SECRET']}}
 enabled(provider){if(!Object.hasOwn(providers,provider))return false;const c=this.credentials(provider),u=new URL(this.url);return !!(c.id&&c.secret&&(u.protocol==='https:'||(provider==='google'&&u.hostname==='localhost'))&&(provider!=='apple'||(u.hostname!=='localhost'&&!/^[\d.]+$/.test(u.hostname))))}
 status(){return{google:this.enabled('google'),apple:this.enabled('apple')}}
 cookie(provider,value,maxAge=600){return `zannah_oauth_${provider}=${value}; HttpOnly; Path=/auth/${provider}; Max-Age=${maxAge}; SameSite=${provider==='apple'?'None':'Lax'}${this.url.startsWith('https:')?'; Secure':''}`}
 start(provider,destination){if(!this.enabled(provider))throw failure('unavailable');const state=random(),binding=random(),nonce=random(),verifier=random();this.db.prepare('DELETE FROM social_states WHERE expires<?').run(Date.now());this.db.prepare('INSERT INTO social_states VALUES(?,?,?,?,?,?,?)').run(hash(state),provider,hash(binding),nonce,verifier,destination==='checkout'?'/?checkout=1':'/account',Date.now()+600000);
  const url=new URL(providers[provider].authorize);url.search=new URLSearchParams({client_id:this.credentials(provider).id,redirect_uri:this.url+`/auth/${provider}/callback`,response_type:'code',scope:provider==='google'?'openid email profile':'name email',state,nonce,...(provider==='google'?{code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',prompt:'select_account'}:{response_mode:'form_post'})}).toString();return{url:url.href,cookie:this.cookie(provider,binding)};
 }
 async claims(provider,token,nonce){
  if(typeof token!=='string'||token.length>16000)throw failure();const pieces=token.split('.');if(pieces.length!==3)throw failure();let head,body;try{head=JSON.parse(Buffer.from(pieces[0],'base64url'));body=JSON.parse(Buffer.from(pieces[1],'base64url'))}catch{throw failure()}
  if(head.alg!=='RS256'||typeof head.kid!=='string')throw failure();
  const response=await this.fetch(providers[provider].keys,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw failure();const {keys}=await response.json();const key=keys?.find(k=>k.kid===head.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'));if(!key)throw failure();
  if(!verify('RSA-SHA256',Buffer.from(pieces[0]+'.'+pieces[1]),createPublicKey({key,format:'jwk'}),Buffer.from(pieces[2],'base64url')))throw failure();
  const now=Math.floor(Date.now()/1000),id=this.credentials(provider).id;
  if(!providers[provider].issuers.includes(body.iss)||body.aud!==id||(body.azp&&body.azp!==id)||!Number.isFinite(body.exp)||body.exp<=now||!Number.isFinite(body.iat)||body.iat>now+60||(body.nbf&&body.nbf>now+60)||body.nonce!==nonce||typeof body.sub!=='string'||!body.sub||body.sub.length>255)throw failure();
  if(![true,'true'].includes(body.email_verified)||typeof body.email!=='string'||body.email.length>150||!/^\S+@[^\s@]+\.[^\s@]+$/.test(body.email))throw failure('email');return body;
 }
 async complete(provider,params,cookies=''){
  if(!this.enabled(provider))throw failure('unavailable');const state=params.get('state')||'',binding=cookies.split(';').map(v=>v.trim()).find(v=>v.startsWith(`zannah_oauth_${provider}=`))?.split('=')[1]||'';
  if(state.length>100||!binding)throw failure('expired');
  const row=this.store.transaction(()=>{const r=this.db.prepare('SELECT * FROM social_states WHERE hash=? AND provider=? AND expires>?').get(hash(state),provider,Date.now());if(!r||!timingSafeEqual(Buffer.from(r.binding),Buffer.from(hash(binding))))throw failure('expired');this.db.prepare('DELETE FROM social_states WHERE hash=?').run(hash(state));return r});
  if(params.get('error'))throw failure('cancelled');const code=params.get('code');if(!code||code.length>4000)throw failure();const credentials=this.credentials(provider);
  const response=await this.fetch(providers[provider].token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code,client_id:credentials.id,client_secret:credentials.secret,redirect_uri:this.url+`/auth/${provider}/callback`,...(provider==='google'?{code_verifier:row.verifier}:{})}),signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw failure();const tokens=await response.json(),claims=await this.claims(provider,tokens.id_token,row.nonce);
  // Provider tokens never enter browser storage or the database. Match immutable provider IDs, never auto-link by email.
  const user=this.store.transaction(()=>{const identity=this.db.prepare('SELECT user_id FROM social_identities WHERE provider=? AND subject=?').get(provider,claims.sub);if(identity)return this.store.userById(identity.user_id);
   const email=claims.email.toLowerCase();if(this.store.user(email))throw failure('existing');
   let name=typeof claims.name==='string'?claims.name:'';
   if(provider==='apple'&&params.get('user')){try{const supplied=JSON.parse(params.get('user'));name=[supplied.name?.firstName,supplied.name?.lastName].filter(v=>typeof v==='string').join(' ')}catch{}}
   name=name.trim().slice(0,100)||'Zannah customer';const salt=randomBytes(16).toString('hex');const created=this.store.addUser({id:randomUUID(),email,name,phone:'',address:'',business:'',salt,password_hash:scryptSync(random(),salt,64).toString('hex'),role:'customer'});
   this.db.prepare('INSERT INTO social_identities VALUES(?,?,?)').run(provider,claims.sub,created.id);this.db.prepare('INSERT OR REPLACE INTO verified_emails VALUES(?,?)').run(created.id,new Date().toISOString());return created;
  });return{user,destination:row.destination};
 }
}
