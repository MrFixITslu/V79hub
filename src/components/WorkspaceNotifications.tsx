import {useEffect,useRef,useState} from 'react';
import {Bell,X} from 'lucide-react';
type Signal={id:string;product:string;title:string;sourceReportedAt:string;acknowledged:boolean};
export function WorkspaceNotifications({organizationId,userId}:{organizationId:string;userId:string}){
 const scopeHeaders={"x-v79-expected-organization":organizationId,"x-v79-expected-user":userId};
 const [open,setOpen]=useState(false),[items,setItems]=useState<Signal[]>([]),[unavailable,setUnavailable]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),request=useRef<AbortController|null>(null);
 function close(){request.current?.abort();request.current=null;setOpen(false);setItems([]);setUnavailable([]);setError('');setBusy(false);dialog.current?.close();trigger.current?.focus();}
 async function load(id?:string){
  if(request.current)return;
  const c=new AbortController();request.current=c;setBusy(true);setError('');
  try{
   if(id){
    const response=await fetch('/api/workspace-notifications/acknowledge',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{...scopeHeaders,'Content-Type':'application/json'},body:JSON.stringify({id}),signal:c.signal});
    const receipt=await response.json();
    if(!response.ok||receipt.ok!==true||receipt.id!==id||receipt.acknowledged!==true)throw Error('Acknowledgement not confirmed. Refresh to check.');
   }
   const response=await fetch('/api/workspace-notifications',{credentials:'same-origin',cache:'no-store',headers:scopeHeaders,signal:c.signal});
   const data=await response.json();
   if(!response.ok||!Array.isArray(data.items)||!Array.isArray(data.unavailable))throw Error('Notifications unavailable.');
   if(request.current===c&&!c.signal.aborted){setItems(data.items);setUnavailable(data.unavailable);}
  }catch(e){if(request.current===c&&!c.signal.aborted){setItems([]);setUnavailable([]);setError(e instanceof Error?e.message:'Notifications unavailable.');}}
  finally{if(request.current===c){request.current=null;setBusy(false);}}
 }
 useEffect(()=>{if(open){dialog.current?.showModal();void load();}return()=>{request.current?.abort();request.current=null;};},[open]);
 return <><button ref={trigger} type="button" onClick={()=>setOpen(true)} aria-label="Workspace notifications" title="Workspace notifications" className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1a3854] bg-[#091728] text-slate-300"><Bell size={16}/></button>
 {open&&<dialog ref={dialog} onCancel={e=>{e.preventDefault();close();}} aria-labelledby="notification-title" className="m-auto w-[min(94vw,36rem)] max-h-[85vh] rounded-2xl border bg-white p-5 text-slate-900 shadow-xl backdrop:bg-black/60">
 <div className="flex items-center justify-between"><h2 id="notification-title" className="text-lg font-semibold">Workspace notifications</h2><button type="button" onClick={close} aria-label="Close notifications"><X size={20}/></button></div>
 <p className="mt-2 text-sm">Current verified operational signals. Acknowledging a signal records your review, not completion of the underlying work.</p>
 <button type="button" disabled={busy} onClick={()=>void load()} className="my-3 rounded border px-3 py-1 text-sm">Refresh</button>
 {busy&&<p role="status">Checking current signals…</p>}{error&&<p role="alert">{error}</p>}
 {!busy&&!error&&!items.length&&<p>No current verified alerts.</p>}
 {items.map(r=><div key={r.id} className="my-2 rounded border p-3"><strong>{r.title}</strong><p className="text-xs">Source: {r.product} · {new Date(r.sourceReportedAt).toLocaleString()}</p>
 {r.acknowledged?<p className="text-sm">Acknowledged</p>:<button type="button" disabled={busy} onClick={()=>void load(r.id)} className="mt-2 rounded border px-2 py-1 text-sm">Acknowledge</button>}</div>)}
 {unavailable.length>0&&<p role="status" className="mt-3 text-sm">Unavailable or stale source data: {unavailable.join(', ')}. This does not mean there are no outstanding tasks.</p>}
 </dialog>}</>;
}
