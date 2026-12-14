import { useEffect, useRef, useState } from "react";
type Evidence={scope:"verified-provider-planning-receipt";commitmentId:string;projectId:string;jobId:string;status:"planning-progress"|"approval-recorded";observedAt:string|null;taskCount:number|null;completedCount:number|null};
export function parseProjectEvidence(value:unknown,expected:{commitmentId:string;projectId:string;jobId:string},now=Date.now()):Evidence|null{
 if(!value||typeof value!=="object")return null;
 const v=value as Evidence;
 if(v.scope!=="verified-provider-planning-receipt"||v.commitmentId!==expected.commitmentId||v.projectId!==expected.projectId||v.jobId!==expected.jobId)return null;
 if(v.status==="approval-recorded")return v.observedAt===null&&v.taskCount===null&&v.completedCount===null?v:null;
 if(v.status!=="planning-progress"||typeof v.observedAt!=="string"||!Number.isFinite(Date.parse(v.observedAt))||now-Date.parse(v.observedAt)<0||now-Date.parse(v.observedAt)>86400000||!Number.isSafeInteger(v.taskCount)||v.taskCount!<=0||v.taskCount!>2000||!Number.isSafeInteger(v.completedCount)||v.completedCount!<0||v.completedCount!>v.taskCount!)return null;
 return v;
}
export function CustomerProjectEvidence({commitmentId,projectId,jobId}:{commitmentId:string;projectId:string;jobId:string}){
 const [value,setValue]=useState<Evidence|null>(null);
 const [state,setState]=useState<"idle"|"loading"|"ready"|"unavailable">("idle");
 const active=useRef<AbortController|null>(null);
 const load=async()=>{
  active.current?.abort();const c=new AbortController();active.current=c;setValue(null);setState("loading");
  const timer=window.setTimeout(()=>c.abort("timeout"),12000);
  try{
   const r=await fetch("/api/operations-centre/customer-overview/"+encodeURIComponent(commitmentId)+"/progress",{method:"GET",cache:"no-store",credentials:"same-origin",signal:c.signal});
   if(!r.ok)throw Error();
   const next=parseProjectEvidence(await r.json(),{commitmentId,projectId,jobId});
   if(!next)throw Error();
   if(active.current===c&&!c.signal.aborted){setValue(next);setState("ready");}
  }catch{if(active.current===c){setValue(null);setState("unavailable");}}
  finally{window.clearTimeout(timer);if(active.current===c)active.current=null;}
 };
 useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
 return <div className="v79-project-evidence">
  <button type="button" className="v79-text-button" disabled={state==="loading"} onClick={()=>void load()}>{state==="idle"?"Check project evidence":"Refresh project evidence"}</button>
  {state==="loading"&&<p role="status">Verifying source receipts…</p>}
  {state==="unavailable"&&<p role="status">Current project evidence unavailable. Verify the source mapping.</p>}
  {value&&<div role="status">{value.status==="planning-progress"?<><strong>{value.completedCount} / {value.taskCount} planning tasks completed</strong><progress aria-label="Planning task completion" value={value.completedCount!} max={value.taskCount!}/><small>FFPRO observation: {new Date(value.observedAt!).toLocaleString("en-LC",{timeZone:"America/St_Lucia"})} AST</small></>:<p>Verified project approval receipt; fresh planning progress is unavailable.</p>}<p>Planning evidence only. Delivery, invoicing and settlement are not verified by this check.</p></div>}
 </div>;
}
