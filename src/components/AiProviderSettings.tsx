import { useEffect, useState } from "react";

type Settings = {revision:number;preferredCloudProvider:string;requestedLocalModel:string;activeLocalModel:string|null;localStatus:string;modelChangeStatus:string;cloudStatus:string;effectiveProvider:string};
const options = [["chatgpt","ChatGPT — subscription access"],["openai","OpenAI API"],["gemini","Google Gemini API"],["claude","Anthropic Claude API"],["local","Local only"]];
export function AiProviderSettings() {
 const [settings,setSettings]=useState<Settings|null>(null);
 const [provider,setProvider]=useState("chatgpt");
 const [model,setModel]=useState("");
 const [code,setCode]=useState("");
 const [step,setStep]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 function apply(s:Settings){
  // A successful HTTP response is not proof of a valid settings contract.
  // Fail closed when a proxy, old backend or preview fixture returns malformed data.
  if(!s || !Number.isSafeInteger(s.revision) || s.revision<0 ||
     !options.some(([value])=>value===s.preferredCloudProvider) ||
     typeof s.requestedLocalModel!=="string" || !s.requestedLocalModel.trim()) {
   setSettings(null);return;
  }
  setSettings(s);setProvider(s.preferredCloudProvider);setModel(s.requestedLocalModel);
 }
 async function load(){try{const r=await fetch("/api/agent/model-settings",{cache:"no-store"});if(r.ok)apply(await r.json());}catch{}}
 useEffect(()=>{void load();},[]);
 async function save(verify=false){
  if(!settings)return;
  setBusy(true);setNotice("");
  try {
   if(verify){
    const r=await fetch("/api/security/mfa/step-up",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
    const data=await r.json();setCode("");if(!r.ok)throw Error(data.error||"Verification failed");
   }
   const r=await fetch("/api/agent/model-settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:settings.revision,preferredCloudProvider:provider,requestedLocalModel:model})});
   const data=await r.json();
   if(data.code==="MFA_STEP_UP_REQUIRED"){setStep(true);setNotice(data.error);return;}
   if(!r.ok)throw Error(data.error||"Settings could not be saved");
   apply(data);setStep(false);setNotice("Preferences saved. Connection and model activation remain subject to verification.");
  }catch(e){setNotice(e instanceof Error?e.message:"Settings unavailable");}finally{setBusy(false);setCode("");}
 }
 if(!settings)return null;
 const field="w-full mt-1 rounded-lg border border-slate-600 bg-[#07111f] px-3 py-2 text-sm text-white";
 return <section className="rounded-2xl border border-[#1a3854] bg-[#091728] p-5 sm:p-6 space-y-4" aria-label="AI model settings">
  <div><h2 className="text-lg font-bold text-white">AI model configuration</h2><p className="text-xs text-slate-400 mt-1">Owner-only preferences. Confidential and unknown information always stays local.</p></div>
  <div className="grid sm:grid-cols-2 gap-4">
   <label className="text-xs text-slate-300">Preferred cloud provider<select className={field} value={provider} onChange={e=>setProvider(e.target.value)} disabled={busy}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className="text-xs text-slate-300">Requested local Ollama model<input className={field} value={model} onChange={e=>setModel(e.target.value)} maxLength={128} disabled={busy}/></label>
  </div>
  <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-300">
   <div>Running local model: <strong>{settings.activeLocalModel||"Unavailable"}</strong></div>
   <div>Model activation: <strong>{settings.modelChangeStatus==="active"?"Active":"Verification required"}</strong></div>
   <div>Cloud connection: <strong>{settings.cloudStatus==="disabled"?"Disabled":"Not connected"}</strong></div>
   <div>Additional AI budget: <strong>EC$0.00</strong></div>
  </div>
  <p className="text-xs text-slate-400">ChatGPT plan use requires an eligible account and approved integration. If unavailable, use the local model or defer. No paid API fallback. New local models require installation and verification before activation.</p>
  {step&&<label className="block text-xs text-slate-300">Authenticator code<input className={field} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,""))}/></label>}
  <div className="flex flex-wrap gap-3 items-center"><button className="rounded-lg bg-[#0A86FF] px-4 py-2 text-xs font-bold text-white disabled:opacity-50" disabled={busy||!model.trim()||(step&&code.length!==6)} onClick={()=>void save(step)}>{busy?"Saving…":step?"Verify and save":"Save preferences"}</button><button className="text-xs text-slate-400" disabled={busy} onClick={()=>void load()}>Reload</button></div>
  {notice&&<p role="status" className="text-xs text-slate-300">{notice}</p>}
 </section>;
}
