import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const providers = new Set(['chatgpt','openai','gemini','claude','local']);
const modelPattern = /^[a-zA-Z0-9][a-zA-Z0-9_.\/:-]{0,127}$/;
const defaultSettings = Object.freeze({revision:0,preferredCloudProvider:'chatgpt',requestedLocalModel:'qwen2.5:1.5b'});
function validModel(value) {
 return typeof value==='string' && modelPattern.test(value) && !value.includes('//') && !value.includes('..') && !/(?:^|[-:/])cloud(?:$|[-:/])/i.test(value);
}
function validate(input) {
 if (!input || typeof input!=='object' || Array.isArray(input) || Object.keys(input).sort().join(',')!=='preferredCloudProvider,requestedLocalModel,revision' ||
 !Number.isSafeInteger(input.revision) || input.revision<0 || !providers.has(input.preferredCloudProvider) || !validModel(input.requestedLocalModel))
 throw new Error('INVALID_SETTINGS');
 return {revision:input.revision,preferredCloudProvider:input.preferredCloudProvider,requestedLocalModel:input.requestedLocalModel};
}
export function createProviderSettingsStore(file) {
 return {
  read() {
   try {return validate(JSON.parse(fs.readFileSync(file,'utf8')));}
   catch(e) {if(e.code==='ENOENT')return {...defaultSettings};throw new Error('SETTINGS_UNAVAILABLE');}
  },
  save(input) {
   const next=validate(input),current=this.read();
   if(next.revision!==current.revision)throw new Error('SETTINGS_CONFLICT');
   next.revision++;
   const temp=path.join(path.dirname(file),'.ai-provider-settings-'+randomUUID());
   let fd;
   try {fd=fs.openSync(temp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(next)+'\n');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temp,file);}
   finally {if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(temp);}catch{}}
   return next;
  }
 };
}
export function effectiveProviderStatus(settings, runtime) {
 const ready=runtime?.modelProvider==='ollama' && runtime?.modelWarmState==='ready' && validModel(runtime?.model);
 return {
  ...settings,
  localProvider:'ollama', activeLocalModel:ready?runtime.model:null,
  localStatus:ready?'ready':'unavailable',
  modelChangeStatus:ready&&runtime.model===settings.requestedLocalModel?'active':'verification-required',
  cloudStatus:settings.preferredCloudProvider==='local'?'disabled':'not-connected',
  effectiveProvider:ready?'ollama':'defer',
  cloudExecutionEnabled:false, additionalBudgetXcdMinor:0, cloudFallbackForPrivate:false,
  subscriptionPolicy:'eligible-plan-only', fallback:'local-or-defer'
 };
}
export function createProviderSettingsHandlers({settings,ownerContext,sameOrigin,runtime,now=Date.now}) {
 const allowed=(req,res)=>{res.setHeader('Cache-Control','no-store');if(!ownerContext(req)) {res.status(403).json({error:'MFA-verified owner access required.'});return false;}return true;};
 const state=async(s)=>effectiveProviderStatus(s,await Promise.resolve().then(runtime).catch(()=>null));
 return {
  get:async(req,res)=>{if(!allowed(req,res))return;try{return res.json(await state(settings.read()));}catch{return res.status(503).json({error:'AI settings unavailable.'});}},
  put:async(req,res)=>{
   if(!allowed(req,res))return;
   if(!sameOrigin(req))return res.status(403).json({error:'Same-origin request required.'});
   const at=req.user?.mfaVerifiedAt,t=now();
   if(!Number.isFinite(at)||at>t||t-at>300000)return res.status(403).json({code:'MFA_STEP_UP_REQUIRED',error:'Re-verify your authenticator before saving.'});
   try {const saved=settings.save(req.body);return res.json(await state(saved));}
   catch(e){if(e.message==='INVALID_SETTINGS')return res.status(400).json({error:'Invalid provider or local model.'});
    if(e.message==='SETTINGS_CONFLICT')return res.status(409).json({error:'Settings changed; reload before saving.'});
    return res.status(503).json({error:'AI settings could not be saved.'});}
  }
 };
}
