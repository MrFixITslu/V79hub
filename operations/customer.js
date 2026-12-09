const $=s=>document.querySelector(s),status=m=>{$("#status").textContent=m;};
const match=location.pathname.match(/^\/customer\/portal\/([A-Za-z0-9_.:-]{1,180})$/);
const org=match?.[1];
const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
let key=null,requestBody=null,submitting=false,allowed=false;
function render(data){if(data.organizationId!==org)throw Error("Workspace mismatch.");
 allowed=data.canRequestSupport===true;$("#projects").hidden=false;$("#support").hidden=!allowed;$("#learning").hidden=false;
 const t=$("#project-list");t.replaceChildren();for(const p of data.projects){const a=make("article","");a.append(make("strong",p.title),make("p","Reference: "+p.reference),make("p","Original commitment: "+p.originalCommitment),make("p",p.status),make("p",p.progress==null?"Progress unavailable":p.progress+"% complete"),make("p",p.eta==null?"Revised ETA unavailable":"Estimated completion: "+p.eta),make("small",p.evidence));t.append(a);}
 if(!t.children.length)t.append(make("p","No approved projects shared."));
 const documents=$("#documents"),view=$("#document-view");documents.replaceChildren();
 if(!data.documents.length)documents.append(make("p","No approved documents or proposals shared."));
 const visible=new Set(data.documents.map(d=>d.id+":"+d.revision));
 if(view.dataset.key&&!visible.has(view.dataset.key)){view.replaceChildren();view.hidden=true;delete view.dataset.key;}
 for(const d of data.documents){
  const b=make("button",d.title+" · v"+d.revision);b.type="button";b.onclick=async()=>{
   try{
    const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/content/"+encodeURIComponent(d.id),{credentials:"same-origin",cache:"no-store"});
    if(!r.ok)throw Error("Shared content unavailable.");
    const c=await r.json();if(c.revision!==d.revision)throw Error("Revision changed. Refresh the portal.");
    view.replaceChildren(make("h3",c.title));
    if(c.kind==="document")view.append(make("p",c.body));
    else view.append(make("p",c.scope),make("p","Exclusions: "+c.exclusions),make("p","Assumptions and tax treatment: "+c.assumptionsAndTaxTreatment),make("p","One-off: EC$"+c.oneOffPrice+" · Monthly: EC$"+c.monthlyPrice+" before tax"),make("p",c.status));
    if(c.kind==="proposal"&&c.packageTitle)view.append(make("p","Service package: "+c.packageTitle+" · minimum term "+c.minimumMonths+" months"));
    if(c.kind==="proposal"&&c.canAccept){
     const button=make("button","Accept this exact offer");button.type="button";
     button.onclick=async()=>{if(!confirm("Accept the displayed scope, exclusions, assumptions, tax treatment and prices before tax? This does not pay an invoice or start work automatically."))return;button.disabled=true;
      try{const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/accept-proposal",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirmed:true,recordId:d.id,revision:c.revision,offerDigest:c.offerDigest})});const v=await r.json();if(!r.ok)throw Error(v.error||"Acceptance unavailable.");view.append(make("p","Acceptance recorded: "+v.reference+". V79 conversion approval pending."));}
      catch(e){view.append(make("p",e.message));button.disabled=false;}
     };view.append(button);
    }
    view.dataset.key=d.id+":"+d.revision;view.hidden=false;
   }catch(e){view.replaceChildren(make("p",e.message));view.hidden=false;}
  };documents.append(b);
 }
 const attachments=$("#attachments");attachments.replaceChildren();
 for(const f of data.attachments||[]){const a=make("a",f.name+" · "+Math.ceil(f.size/1024)+" KB");a.href="/api/customer-portal/"+encodeURIComponent(org)+"/attachments/"+encodeURIComponent(f.id);a.download="";a.rel="noreferrer";const row=make("p","");row.append(a);attachments.append(row);}
 if(!attachments.children.length)attachments.append(make("p","No approved project attachments shared."));
 status("Customer workspace ready.");
}
function unavailable(message){status(message);allowed=false;for(const s of ["#projects","#support","#learning"])$(s).hidden=true;$("#project-list").replaceChildren();$("#receipt").replaceChildren();$("#documents").replaceChildren();$("#attachments").replaceChildren();$("#training-list").replaceChildren();$("#support-history").replaceChildren();$("#document-view").replaceChildren();$("#document-view").hidden=true;delete $("#document-view").dataset.key;}
async function load(){if(!org)throw Error("Open your assigned customer portal.");
 const r=await fetch("/api/customer-portal/"+encodeURIComponent(org),{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error("Sign in to your qualified business workspace. Portal access must be granted.");render(await r.json());
 const stream=new EventSource("/api/customer-portal/"+encodeURIComponent(org)+"/events");
 stream.addEventListener("workspace",e=>{try{render(JSON.parse(e.data));}catch{unavailable("Workspace data unavailable.");stream.close();}});
 stream.addEventListener("unavailable",()=>{unavailable("Portal access unavailable.");stream.close();});
 stream.onerror=()=>{unavailable("Refreshing verified workspace connection…");};
 window.addEventListener("pagehide",()=>stream.close(),{once:true});
}
$("#ticket").onsubmit=async e=>{
 e.preventDefault();if(submitting||!allowed)return;
 const form=e.currentTarget,b=Object.fromEntries(new FormData(form));const raw=JSON.stringify(b);
 if(raw!==requestBody){key=crypto.randomUUID();requestBody=raw;}
 submitting=true;const button=form.querySelector("button");button.disabled=true;
 try{
  const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/support",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({...b,idempotencyKey:key})});const data=await r.json();
  if(!r.ok||data.submitted!==true)throw Error(data.error||"Receipt unavailable. Retry the same request.");
  const box=$("#receipt");box.replaceChildren(make("strong","Confirmed reference: "+data.reference),make("p",data.acknowledgementEmail==="queued"?"Acknowledgement queued; delivery not confirmed.":"Email delivery unverified."));
  if(data.portalUrl){const u=new URL(data.portalUrl);if(u.origin==="https://tiquet.v79sl.com"&&/^\/portal\/[A-Za-z0-9_-]{40,180}$/.test(u.pathname)){const a=make("a","Private ticket tracking");a.href=u.href;a.rel="noreferrer";box.append(a);}}
  const feedback=document.createElement("select");for(const [v,t] of [["","Select feedback"],["helpful","Helpful"],["needs-improvement","Needs improvement"],["complaint","Complaint"]]){const o=make("option",t);o.value=v;feedback.append(o);}
  const send=make("button","Record feedback");send.type="button";send.onclick=async()=>{if(!feedback.value)return;send.disabled=true;try{const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/feedback",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference:data.reference,category:feedback.value})});const v=await r.json();if(!r.ok)throw Error(v.error||"Feedback unavailable.");box.append(make("p","Feedback recorded."));feedback.disabled=true;}catch(e){box.append(make("p",e.message));send.disabled=false;}};box.append(feedback,send);
  form.reset();key=null;requestBody=null;
 }catch(err){$("#receipt").textContent=err.message;}finally{submitting=false;button.disabled=false;}
};
$("#support-history-refresh").onclick=async()=>{
 const box=$("#support-history"),button=$("#support-history-refresh");button.disabled=true;box.textContent="Loading support history…";
 try{const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/support-history",{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error("Support history unavailable.");const items=await r.json();box.replaceChildren();
 for(const t of items){const a=make("article","");a.append(make("strong",t.reference),make("p",t.recordedAt));for(const reply of t.replies)a.append(make("p",reply.at+" · "+reply.message));if(t.resolved)a.append(make("p","You confirmed resolution."));else if(t.replies.length){const b=make("button","Confirm my issue is resolved");b.onclick=async()=>{if(!confirm("Confirm this support issue has been resolved?"))return;b.disabled=true;try{const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/confirm-resolution",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirmed:true,reference:t.reference})});if(!r.ok)throw Error("Resolution confirmation unavailable.");a.append(make("p","Resolution confirmed."));}catch(e){a.append(make("p",e.message));b.disabled=false;}};a.append(b);}box.append(a);}
 if(!items.length)box.append(make("p","No support requests recorded."));
 }catch(e){box.textContent=e.message;}finally{button.disabled=false;}
};
$("#training-refresh").onclick=async()=>{
 const box=$("#training-list"),button=$("#training-refresh");button.disabled=true;box.textContent="Loading verified training…";
 try{
  const r=await fetch("/api/customer-portal/"+encodeURIComponent(org)+"/training",{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error("Training evidence unavailable.");const v=await r.json();box.replaceChildren();
  for(const t of v.assignments){const a=make("article","");a.append(make("strong",t.title),make("p","Due: "+t.dueDate),make("p",t.accessStatus));if(t.progress?.enrolled)a.append(make("p",t.progress.completedLessons+" of "+t.progress.totalLessons+" lessons completed"));box.append(a);}
  if(!v.assignments.length)box.append(make("p","No training assigned."));
  if(v.launchAvailable){const a=make("a","Launch Academy through Hub");a.href="/api/apps/academy/launch";box.append(a);}
 }catch(e){box.textContent=e.message;}finally{button.disabled=false;}
};
load().catch(e=>{status(e.message);allowed=false;for(const s of ["#projects","#support","#learning"])$(s).hidden=true;});
