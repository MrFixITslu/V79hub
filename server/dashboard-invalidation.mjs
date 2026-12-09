import {verifyPlatformRequest} from './platform-contract.mjs';
export const DASHBOARD_EVENT_PATH='/api/platform/dashboard-events';
const products=new Set(['tiquet','marketing','ffpro','academy','pos','website']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const allowedKeys=['id','type','version','organizationRef','occurredAt'];
// Events are hints only: no metric, user, workflow or business mutation is accepted.
export function createDashboardInvalidation({env=process.env, authorize, notify, now=Date.now}) {
 const seen=new Map(), last=new Map();
 return function receive(req,res) {
  res.setHeader('Cache-Control','no-store');
  const product=req.get('x-v79-service-id');
  if(!products.has(product)) return res.status(401).json({error:'Invalid event source'});
  const secret=String(env['V79_DASHBOARD_EVENT_'+product.toUpperCase()+'_SECRET']||'');
  if(secret.length<32) return res.status(503).json({error:'Source not configured'});
  const raw=req.rawBody?.toString('utf8');
  if(typeof raw!=='string'||Buffer.byteLength(raw)>2048) return res.status(400).json({error:'Invalid event'});
  const sig=req.get('x-v79-signature')||'';
  if(!/^[a-f0-9]{64}$/i.test(sig)||!verifyPlatformRequest({method:'POST',pathname:DASHBOARD_EVENT_PATH,
      timestamp:req.get('x-v79-timestamp'),body:raw,secret,signature:sig})) return res.status(401).json({error:'Invalid event signature'});
  let e;
  try {e=JSON.parse(raw)} catch{return res.status(400).json({error:'Invalid event'})}
  if(!e||Array.isArray(e)||Object.keys(e).some(k=>!allowedKeys.includes(k))||
   typeof e.id!=='string'||!uuid.test(e.id)||e.type!=='dashboard.changed'||e.version!==1||
   typeof e.organizationRef!=='string'||!e.organizationRef.trim()||e.organizationRef.length>180||
   typeof e.occurredAt!=='string'||!Number.isFinite(Date.parse(e.occurredAt))||
   Date.parse(e.occurredAt)>now()+300000) return res.status(400).json({error:'Invalid event'});
  if(!authorize(product,e.organizationRef)) return res.status(403).json({error:'Workspace not permitted'});
  const key=product+':'+e.organizationRef+':'+e.id.toLowerCase(), scope=product+':'+e.organizationRef;
  const t=now();
  for(const [k,at] of seen) if(t-at>600000) seen.delete(k);
  for(const [k,at] of last) if(t-at>600000) last.delete(k);
  if(seen.has(key)) return res.status(200).json({accepted:true,duplicate:true});
  // Invalidation is idempotent; rate limit excess events and rely on reconciliation.
  if(seen.size>=10000||last.size>=10000||t-(last.get(scope)??-Infinity)<250)
    return res.status(429).json({error:'Retry later'});
  try {notify(e.organizationRef,product)} catch{return res.status(503).json({error:'Delivery unavailable'})}
  seen.set(key,t);last.set(scope,t);
  return res.status(202).json({accepted:true,duplicate:false});
 };
}
