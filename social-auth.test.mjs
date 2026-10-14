import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generateKeyPairSync,sign} from 'node:crypto';
import {Store} from './database.mjs';
import {CustomerServices} from './customer-services.mjs';
import {SocialAuth} from './social-auth.mjs';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'test-key',use:'sig',alg:'RS256'};
function jwt(body){const input=Buffer.from(JSON.stringify({alg:'RS256',kid:jwk.kid})).toString('base64url')+'.'+Buffer.from(JSON.stringify(body)).toString('base64url');return input+'.'+sign('RSA-SHA256',Buffer.from(input),privateKey).toString('base64url')}
function fixture(provider='google'){
 const store=new Store(mkdtempSync(join(tmpdir(),'zannah-social-')));new CustomerServices(store,{env:{}});let claims,calls=0;
 const social=new SocialAuth(store,{env:{GOOGLE_CLIENT_ID:'google-test',GOOGLE_CLIENT_SECRET:'not-real',APPLE_CLIENT_ID:'apple-test',APPLE_CLIENT_SECRET:'not-real'},publicUrl:'https://store.example',fetch:async(url,options)=>{if(url.endsWith('/token')){calls++;assert.equal(options.body.get('grant_type'),'authorization_code');if(provider==='google')assert.ok(options.body.get('code_verifier'));return{ok:true,json:async()=>({id_token:jwt(claims)})}}return{ok:true,json:async()=>({keys:[jwk]})}}});
 const start=social.start(provider,'checkout'),url=new URL(start.url),nonce=url.searchParams.get('nonce'),state=url.searchParams.get('state'),cookie=start.cookie.split(';')[0];claims={iss:provider==='google'?'https://accounts.google.com':'https://appleid.apple.com',sub:'subject-1',aud:provider+'-test',iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+300,nonce,email:'social@example.invalid',email_verified:true,name:'Test Customer'};
 return{store,social,start,claims,cookie,params:new URLSearchParams({state,code:'test-code'}),calls:()=>calls};
}
test('social sign-in binds browser state, verifies tokens, persists identity and blocks replay',async()=>{const f=fixture();try{
 await assert.rejects(f.social.complete('google',f.params,'zannah_oauth_google=wrong'));
 assert.equal(f.calls(),0);const result=await f.social.complete('google',f.params,f.cookie);assert.equal(result.user.role,'customer');assert.equal(result.destination,'/?checkout=1');assert.equal(f.store.db.prepare('SELECT count(*) AS n FROM social_identities').get().n,1);assert.equal(f.store.db.prepare('SELECT count(*) AS n FROM verified_emails').get().n,1);await assert.rejects(f.social.complete('google',f.params,f.cookie));assert.equal(f.calls(),1);
 const next=f.social.start('google','https://evil.example');f.claims.nonce=new URL(next.url).searchParams.get('nonce');const again=await f.social.complete('google',new URLSearchParams({state:new URL(next.url).searchParams.get('state'),code:'again'}),next.cookie.split(';')[0]);assert.equal(again.user.id,result.user.id);assert.equal(again.destination,'/account');
 }finally{f.store.close()}});
test('social tokens reject wrong audience, nonce, issuer, expired or unverified claims and signature tampering',async()=>{const f=fixture();try{for(const changes of [{aud:'other'},{nonce:'wrong'},{iss:'https://evil.example'},{exp:0},{email_verified:false}])await assert.rejects(f.social.claims('google',jwt({...f.claims,...changes}),f.claims.nonce));const valid=jwt(f.claims),parts=valid.split('.');parts[1]=Buffer.from(JSON.stringify({...f.claims,email:'intruder@example.invalid'})).toString('base64url');await assert.rejects(f.social.claims('google',parts.join('.'),f.claims.nonce));}finally{f.store.close()}});
test('social sign-in never links an existing account just by matching its email',async()=>{const f=fixture();try{f.store.addUser({id:'existing-admin',email:f.claims.email,name:'Existing',phone:'08000000000',salt:'x',password_hash:'x',role:'admin'});await assert.rejects(f.social.complete('google',f.params,f.cookie),e=>e.socialCode==='existing');assert.equal(f.store.db.prepare('SELECT count(*) AS n FROM social_identities').get().n,0);}finally{f.store.close()}});
test('Apple uses form_post, secure cookies and verified provider email, and cannot enable on localhost',async()=>{const f=fixture('apple');try{assert.equal(new URL(f.start.url).searchParams.get('response_mode'),'form_post');assert.match(f.start.cookie,/SameSite=None; Secure/);f.params.set('user',JSON.stringify({name:{firstName:'Test',lastName:'Apple'},email:'untrusted@example.invalid'}));const result=await f.social.complete('apple',f.params,f.cookie);assert.equal(result.user.email,f.claims.email);assert.equal(result.user.name,'Test Apple');const local=new SocialAuth(f.store,{env:{APPLE_CLIENT_ID:'x',APPLE_CLIENT_SECRET:'x'},publicUrl:'http://localhost:3000'});assert.equal(local.enabled('apple'),false);assert.throws(()=>local.start('apple'));}finally{f.store.close()}});
