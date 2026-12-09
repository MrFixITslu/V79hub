// Dedicated provider grant. No access token is exposed to browser or agents.
import fs from 'node:fs/promises';
import {constants} from 'node:fs';
const SCOPE='https://www.googleapis.com/auth/drive.file';
export function privateDriveCredentialBroker({file,organizationId,ownerEmail,rootId,enabled,fetchImpl=fetch,now=Date.now}){
 let cache=null,inFlight=null;
 async function load(){
  let h;
  try{
   h=await fs.open(file,constants.O_RDONLY|constants.O_NOFOLLOW);
   const s=await h.stat();
   if(!s.isFile()||s.uid!==process.getuid()||(s.mode&0o077)!==0||s.size>16384)throw Error();
   const c=JSON.parse(await h.readFile('utf8'));
   if(c.schema!==1||c.organizationId!==organizationId||c.ownerEmail!==ownerEmail||c.rootId!==rootId||
     !Array.isArray(c.scopes)||c.scopes.length!==1||c.scopes[0]!==SCOPE||
     !['client_id','client_secret','refresh_token'].every(k=>typeof c[k]==='string'&&c[k].length>0&&c[k].length<=8192&&!/[\r\n]/.test(c[k])))throw Error();
   return c;
  }catch{throw Error('Dedicated Drive grant unavailable');}finally{await h?.close();}
 }
 async function obtain(){
  const c=await load();
  if(cache&&cache.expiresAt>now()+60000&&cache.refreshToken===c.refresh_token&&cache.clientId===c.client_id)return cache.token;
  const response=await fetchImpl('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id:c.client_id,client_secret:c.client_secret,refresh_token:c.refresh_token,grant_type:'refresh_token'}).toString()});
  if(!response.ok){cache=null;throw Error('Drive reauthorisation required');}
  const t=await response.json();
  if(typeof t.access_token!=='string'||!t.access_token||/[\r\n]/.test(t.access_token)||t.token_type?.toLowerCase()!=='bearer'||
     !Number.isFinite(t.expires_in)||t.expires_in<120||t.expires_in>86400||(t.scope&&t.scope!==SCOPE)||
     (t.refresh_token&&t.refresh_token!==c.refresh_token)||!enabled())throw Error('Drive grant rejected');
  cache={token:t.access_token,expiresAt:now()+t.expires_in*1000,refreshToken:c.refresh_token,clientId:c.client_id};
  return cache.token;
 }
 return Object.freeze({async getAccessToken(service){
  if(!enabled()||!['drive','workspace'].includes(service))throw Error('Drive integration disabled');
  inFlight??=obtain().finally(()=>{inFlight=null});
  return inFlight;
 },clear(){cache=null;}});
}
