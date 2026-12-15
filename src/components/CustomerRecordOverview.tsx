import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { CustomerProjectEvidence } from "./CustomerProjectEvidence";

type LinkRow={commitmentId:string;leadId:number;committedAt:string;currency:"XCD";contractValueMinor:number;reviewRequired:boolean;projectId:string|null;jobId:string|null};
type Customer={organizationId:string;commitments:LinkRow[]};
type Overview={scope:"recorded-owner-commercial-links";generatedAt:string;customers:Customer[]};
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export function parseCustomerOverview(value:unknown):Overview|null{
 if(!value||typeof value!=="object")return null;
 const v=value as Overview;
 if(v.scope!=="recorded-owner-commercial-links"||typeof v.generatedAt!=="string"||!Number.isFinite(Date.parse(v.generatedAt))||!Array.isArray(v.customers)||v.customers.length>2000)return null;
 const seen=new Set<string>();
 for(const c of v.customers){
  if(!c||typeof c.organizationId!=="string"||!/^[A-Za-z0-9_.:-]{1,180}$/.test(c.organizationId)||seen.has(c.organizationId)||!Array.isArray(c.commitments)||c.commitments.length>2000)return null;
  seen.add(c.organizationId);
  for(const r of c.commitments){
   if(!r||!uuid(r.commitmentId)||!Number.isSafeInteger(r.leadId)||r.leadId<1||r.currency!=="XCD"||!Number.isSafeInteger(r.contractValueMinor)||r.contractValueMinor<0||typeof r.reviewRequired!=="boolean"||typeof r.committedAt!=="string"||!Number.isFinite(Date.parse(r.committedAt))||!((r.projectId===null&&r.jobId===null)||(uuid(r.projectId)&&typeof r.jobId==="string"&&r.jobId.length>0&&r.jobId.length<=180)))return null;
  }
 }
 return {scope:v.scope,generatedAt:v.generatedAt,customers:v.customers.map(c=>({organizationId:c.organizationId,commitments:c.commitments.map(r=>({commitmentId:r.commitmentId,leadId:r.leadId,committedAt:r.committedAt,currency:r.currency,contractValueMinor:r.contractValueMinor,reviewRequired:r.reviewRequired,projectId:r.projectId,jobId:r.jobId}))}))};
}
export function recordedCommercialTotals(data:Overview){
 const rows=data.customers.flatMap(c=>c.commitments);
 const distinct=new Set(rows.map(r=>r.commitmentId)),leads=new Set(rows.map(r=>r.leadId));
 const mapped=rows.filter(r=>r.projectId!==null&&r.jobId!==null);
 if(rows.length>2000||distinct.size!==rows.length||leads.size!==rows.length||new Set(mapped.map(r=>r.projectId)).size!==mapped.length||new Set(mapped.map(r=>r.jobId)).size!==mapped.length)return null;
 let value=0;
 for(const r of rows){value+=r.contractValueMinor;if(!Number.isSafeInteger(value))return null;}
 return {customers:data.customers.length,commitments:rows.length,mapped:mapped.length,reviewRequired:rows.filter(r=>r.reviewRequired).length,valueMinor:value};
}
const format=new Intl.NumberFormat("en-LC",{style:"currency",currency:"XCD",currencyDisplay:"code"});
export function CustomerRecordOverview(){
 const [data,setData]=useState<Overview|null>(null);
 const [state,setState]=useState<"idle"|"loading"|"ready"|"unavailable">("idle");
 const [selected,setSelected]=useState("");
 const active=useRef<AbortController|null>(null);
 const load=async()=>{
  active.current?.abort();const controller=new AbortController();active.current=controller;
  setData(null);setSelected("");setState("loading");
  const timer=window.setTimeout(()=>controller.abort("timeout"),8000);
  try{
   const r=await fetch("/api/operations-centre/customer-overview",{method:"GET",cache:"no-store",credentials:"same-origin",signal:controller.signal});
   if(!r.ok)throw Error();
   const parsed=parseCustomerOverview(await r.json());
   if(!parsed||Math.abs(Date.now()-Date.parse(parsed.generatedAt))>30000)throw Error();
   if(active.current===controller&&!controller.signal.aborted){setData(parsed);setState("ready");}
  }catch{if(active.current===controller){setData(null);setState("unavailable");}}
  finally{window.clearTimeout(timer);if(active.current===controller)active.current=null;}
 };
 useEffect(()=>{
  const clear=()=>{active.current?.abort();active.current=null;setData(null);setSelected("");setState("idle");};
  const hidden=()=>{if(document.visibilityState==="hidden")clear();};
  document.addEventListener("visibilitychange",hidden);
  window.addEventListener("v79:dashboard-invalidated",clear);
  return()=>{active.current?.abort();active.current=null;document.removeEventListener("visibilitychange",hidden);window.removeEventListener("v79:dashboard-invalidated",clear);};
 },[]);
 const customer=data?.customers.find(c=>c.organizationId===selected);
 const totals=data?recordedCommercialTotals(data):null;
 return <section className="v79-unified-panel" aria-label="Customer record links">
  <div className="v79-section-heading"><div><h2>Customer 360 · linked records</h2><p>Founder-only · recorded commercial commitments</p></div>
  <button type="button" className="v79-secondary" onClick={()=>void load()} disabled={state==="loading"}><RefreshCw size={15}/>{state==="idle"?"Load linked records":"Refresh records"}</button></div>
  {state==="unavailable"&&<p role="status" className="v79-unified-muted">Customer records unavailable. Check founder access and the operations centre.</p>}
  {state==="loading"&&<p role="status">Checking recorded links…</p>}
  {data&&<><p className="v79-unified-muted">{data.customers.length} currently qualified customer organisations in the returned portal records.</p>
  {totals?<div className="v79-record-totals"><h3>Recorded commercial commitments</h3><dl className="v79-snapshot-values"><div><dt>Qualified organisations in scope</dt><dd>{totals.customers}</dd></div><div><dt>Recorded commitments</dt><dd>{totals.commitments}</dd></div><div><dt>Currently mapped projects</dt><dd>{totals.mapped}</dd></div><div><dt>Cancellation or compensation reviews</dt><dd>{totals.reviewRequired}</dd></div><div><dt>Historical committed contract value</dt><dd>{format.format(totals.valueMinor/100)}</dd></div><div><dt>Delivered / invoiced / paid</dt><dd>Not verified</dd></div></dl></div>:<p role="status">Aggregate totals unavailable; reconcile recorded links before use.</p>}
  <label className="v79-record-selector">Customer organisation<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select a customer</option>{data.customers.map(c=><option key={c.organizationId} value={c.organizationId}>{c.organizationId}</option>)}</select></label>
  {customer&&<div className="v79-record-list">{customer.commitments.length===0&&<p>No matching durable commitments reported.</p>}{customer.commitments.map(r=><article key={r.commitmentId}><h3>CRM lead #{r.leadId}</h3><dl><div><dt>Recorded contract value</dt><dd>{format.format(r.contractValueMinor/100)}</dd></div><div><dt>Project reference</dt><dd>{r.projectId||"No current recorded mapping"}</dd></div><div><dt>Tiquet job reference</dt><dd>{r.jobId||"Not linked"}</dd></div></dl><p>{r.reviewRequired?"Cancellation or compensation review recorded; check current terms.":"Recorded commitment; current fulfilment is not verified here."}</p>{r.projectId&&r.jobId&&<CustomerProjectEvidence key={r.commitmentId+":"+r.projectId+":"+r.jobId} commitmentId={r.commitmentId} projectId={r.projectId} jobId={r.jobId}/>}</article>)}</div>}</>}
  <p className="v79-unified-muted">Contract values are historical commitments, not recognised revenue, outstanding balances or a live sales pipeline.</p>
  <a className="v79-text-button" href="/operations/customer-portals" target="_blank" rel="noopener noreferrer">Review customer portal records <ArrowUpRight size={15}/></a>
 </section>;
}
