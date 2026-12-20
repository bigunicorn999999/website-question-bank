/* The system browser authenticates with Google. Only a single Google credential
 * sealed for this instance of the app can travel back through the package intent.
 * No credentials, return URLs or private keys are written to disk by this module. */
const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
const encode=v=>btoa(String.fromCharCode(...new Uint8Array(v))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const scheme={name:'RSA-OAEP',hash:'SHA-256'};
const data=(iv,state)=>({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(state)});
export const wellFormed=s=>/^[\w-]{32}\.[\w-]{392}$/.test(s);
export async function challenge(){
 const {publicKey,privateKey}=await crypto.subtle.generateKey({...scheme,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['wrapKey','unwrapKey']);
 const state=encode(bytes(24)),created=Date.now();
 const request=state+'.'+encode(await crypto.subtle.exportKey('spki',publicKey));
 let used=false;
 return {request,async open(reply){
   if(used||Date.now()-created>240000||!/^[\w-]{32}\.[\w-]{342}\.[\w-]{16}\.[\w-]{40,9600}$/.test(reply))throw Error('Expired sign-in');
   const [nonce,wrapped,iv,cipher]=reply.split('.');
   if(nonce!==state)throw Error('Unrecognized sign-in');
   used=true;
   const key=await crypto.subtle.unwrapKey('raw',decode(wrapped),privateKey,scheme,{name:'AES-GCM'},false,['decrypt']);
   return new TextDecoder().decode(await crypto.subtle.decrypt(data(decode(iv),state),key,decode(cipher)))
 }}
}
export async function seal(request,credential){
 if(!wellFormed(request)||!credential||credential.length>6700)throw Error('Invalid request');
 const [nonce,der]=request.split('.');
 const pub=await crypto.subtle.importKey('spki',decode(der),scheme,false,['wrapKey']);
 if(pub.algorithm.modulusLength!==2048)throw Error('Unrecognized key');
 const iv=bytes(12),key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
 const wrapped=await crypto.subtle.wrapKey('raw',key,pub,scheme);
 const cipher=await crypto.subtle.encrypt(data(iv,nonce),key,new TextEncoder().encode(credential));
 return [nonce,encode(wrapped),encode(iv),encode(cipher)].join('.')
}
let cancel;
export async function authorize(){
 cancel?.();
 const pending=await challenge();
 return new Promise((resolve,reject)=>{
   const done=()=>{
     clearTimeout(timer);window.removeEventListener('message',receive);
     window.removeEventListener('orbit-login-cancel',abort);cancel=null
   };
   const abort=()=>{done();reject(Error('Cancelled'))};
   const receive=ev=>{
     if(ev.source!==null||typeof ev.data!=='string'||!ev.data.startsWith('orbit:signed:'+pending.request.slice(0,32)+'.'))return;
     done();pending.open(ev.data.slice(13)).then(resolve,reject)
   };
   const timer=setTimeout(abort,240000);cancel=abort;
   window.addEventListener('message',receive);
   window.addEventListener('orbit-login-cancel',abort);
   location.href='orbit-study://login/'+pending.request
 })
}
