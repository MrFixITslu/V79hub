const $=s=>document.querySelector(s);
const status=m=>{$("#status").textContent=m;};
const fields={
 commercial:{title:160,scope:4000,localCostEvidence:6000,marketEvidence:6000,proposedTerms:6000,risks:4000},
 sop:{title:160,scenario:500,department:120,prerequisites:2000,instructions:12000,evidence:4000,approvals:2000,successCriteria:4000,escalation:2000,relatedDocuments:4000,reviewDate:10,workforceRoles:240},
 assessment:{title:160,customerReference:128,objectives:4000,currentProcess:6000,challenges:6000,evidence:6000,risks:4000,proposedNextSteps:6000,consultationEvidence:4000,assessmentTier:80,pilotBaseline:4000,pilotSuccessCriteria:4000,trainingNeeds:4000},
 proposal:{pricingEstimateReference:240,monthlyPricingEstimateReference:240,marginExceptionReason:4000,title:160,assessmentReference:240,commercialReference:240,servicePackageReference:240,scope:4000,exclusions:4000,costBreakdown:6000,oneOffCostXcd:11,monthlyCostXcd:11,targetMarginPercent:5,assumptionsAndTaxTreatment:4000,offeredOneOffXcd:11,offeredMonthlyXcd:11},
 document:{title:160,customerReference:128,body:16000,sourceEvidence:4000},
 "service-package":{title:160,commercialReference:240,serviceCategory:120,targetCustomers:1000,included:6000,excluded:4000,serviceLimits:4000,serviceLevels:4000,billingTerms:4000,pricingMode:20,minimumMonths:2,oneOffCostXcd:11,monthlyCostXcd:11,targetMarginPercent:7,offeredOneOffXcd:11,offeredMonthlyXcd:11,validUntil:10,costEvidence:4000,marketEvidence:4000,taxTreatment:2000}
};
let kind="commercial",selected=null,state=null,busy=false,pendingRequest=null;
const title=k=>k.replace(/([A-Z])/g," $1").replace(/^./,v=>v.toUpperCase());
function make(tag,t){const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;}
async function request(path,data){const r=await fetch("/api/operations-centre"+path,{credentials:"same-origin",cache:"no-store",...(data===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})});let result;try{result=await r.json();}catch{throw Error("Session or service unavailable.");}if(!r.ok)throw Error(result.error||"Request unavailable.");return result;}
function form(record=null){selected=record;pendingRequest=null;if(record)kind=record.kind;$("#fields").replaceChildren();$("#form-title").textContent=record?"New revision of "+record.data.title:"New "+title(kind);
 for(const [k,max] of Object.entries(fields[kind])){const label=make("label",title(k));const reference=k==="assessmentReference"||k==="commercialReference"||k==="servicePackageReference";
 const input=make(reference||k==="pricingMode"?"select":max>200?"textarea":"input");input.name=k;input.required=!["pricingEstimateReference","monthlyPricingEstimateReference","marginExceptionReason"].includes(k);input.maxLength=max;
 if(reference){
  const blank=make("option",k==="servicePackageReference"?"Bespoke — no package":"Select latest source revision");blank.value=k==="servicePackageReference"?"bespoke":"";input.append(blank);
  const latest=new Map();for(const r of state?.records||[])latest.set(r.id,r);
  for(const r of latest.values())if(r.kind===(k==="assessmentReference"?"assessment":k==="servicePackageReference"?"service-package":"commercial")){
   if(r.kind==="service-package"){const d=state.decisions.filter(x=>x.id===r.id).at(-1);if(d?.decision!=="approve-service-package"||d.fingerprint!==r.fingerprint)continue;}
   if(r.kind==="assessment"&&!(state.decisions||[]).some(d=>d.id===r.id&&d.fingerprint===r.fingerprint&&d.decision==="qualify-assessment"))continue;
   if(kind==="service-package"&&r.kind==="commercial"){const d=state.decisions.filter(x=>x.id===r.id).at(-1);if(d?.decision!=="approve-commercial"||d.fingerprint!==r.fingerprint)continue;}
   const option=make("option",r.data.title+" · v"+r.revision);option.value=[r.id,r.revision,r.fingerprint].join(":");input.append(option);
  }
 }
 if(k==="pricingEstimateReference")input.placeholder="Optional exact saved ONE-OFF estimate reference";
 if(k==="monthlyPricingEstimateReference")input.placeholder="Optional exact saved MONTHLY estimate reference";
 if(k==="marginExceptionReason")input.placeholder="Only for an actual below-35% offer: explain business value, risks and cost coverage.";
 if(k==="reviewDate"||k==="validUntil")input.type="date";
 if(k==="pricingMode"){for(const [v,t] of [["","Select pricing mode"],["fixed","Fixed rates"],["quote-only","Quote only"]]){const o=make("option",t);o.value=v;input.append(o);}}
 if(["oneOffCostXcd","monthlyCostXcd","targetMarginPercent","offeredOneOffXcd","offeredMonthlyXcd"].includes(k)){input.inputMode="decimal";input.placeholder=kind==="service-package"?"XCD/percentage, or not-set for quote-only":"Enter actual amount; no default";}
 if(k==="workforceRoles")input.placeholder="none or comma-separated roles, e.g. ceo,coo";
 input.value=record?.data[k]||(k==="servicePackageReference"?"bespoke":"");label.append(input);$("#fields").append(label);}
}
async function action(fn){if(busy)return;busy=true;document.querySelectorAll("button").forEach(b=>b.disabled=true);try{await fn();}catch(e){status(e.message);}finally{busy=false;document.querySelectorAll("button").forEach(b=>b.disabled=false);}}
function render(){const target=$("#records");target.replaceChildren();const current=new Map();for(const r of state.records)current.set(r.id,r);for(const r of [...state.records].reverse().filter(r=>r.kind===kind)){const a=make("article");a.append(make("strong",r.data.title+" · v"+r.revision),make("p",r.createdAt));const d=state.decisions.filter(x=>x.id===r.id&&x.revision===r.revision);for(const x of d)a.append(make("p",x.decision+" · "+x.evidenceProvenance+" · "+x.createdAt+"\n"+x.evidence));const detail=make("details");detail.append(make("summary","View immutable content"));for(const [k,v] of Object.entries(r.data))detail.append(make("p",title(k)+": "+v));a.append(detail);
 if(r.kind==="service-package"&&r.costing){a.append(make("p","Internal fixed-rate floors: EC$"+r.costing.oneOffPriceFloorXcd+" one-off · EC$"+r.costing.monthlyPriceFloorXcd+" monthly"));}
 if(r.kind==="proposal"&&r.costing){if(r.marginException)a.append(make("p","FOUNDER EXCEPTION REQUIRED — "+r.marginException.periods.map(p=>p.period+": "+p.classification).join(", ")));if(r.servicePackage)a.append(make("p","Package: "+r.servicePackage.title+" · v"+r.servicePackage.revision+" · minimum "+r.servicePackage.minimumMonths+" months"));const c=r.costing;a.append(make("p","INTERNAL DRAFT — NOT A QUOTATION"),make("p","One-off price floor: EC$"+c.oneOffPriceFloorXcd+" · Monthly price floor: EC$"+c.monthlyPriceFloorXcd),make("p","First-year floor: EC$"+c.firstYearFloorXcd+" before tax · target margin "+c.targetMarginPercent+"%"),make("small","Owner-entered cost basis. Commercial terms, CEO review and founder approval remain outstanding."));}
 if(current.get(r.id)===r){const edit=make("button","New revision");edit.onclick=()=>form(r);a.append(edit);
 const review=make("button","Prepare exact review request");review.onclick=()=>action(async()=>{
  const c=await request("/review-request/"+encodeURIComponent(r.id));
  const box=make("textarea");box.readOnly=true;box.value="Create separate work items in the existing Workforce Workboard for each role: "+c.roles.join(", ")+"\nSystem: "+c.system+"\nTitle: "+c.title+"\nDetail: "+c.detail+"\nAccept each advisory review, then return here for the founder decision.";
  a.append(box);status("Review request prepared. No work item or external action executed.");
 });a.append(review);
 const l=make("label","Founder review evidence / rationale"),e=make("textarea");e.maxLength=4000;l.append(e);a.append(l);
 const choices={sop:[["publish-sop","Publish exact revision"]],assessment:[["record-assessment-decision","Record assessment review"],["qualify-assessment","Qualify reviewed assessment"]],commercial:[["approve-commercial","Approve commercial terms"]],proposal:[...(r.marginException?[["approve-margin-exception","Approve exact margin exception (not the offer)"]]:[]),["approve-proposal","Approve exact offer"]],document:[["approve-document","Approve exact document"]],"service-package":[["approve-service-package","Approve internal package"]]};
 for(const [decision,label] of choices[r.kind]||[]){const b=make("button",label);b.onclick=()=>action(async()=>{if(!e.value.trim())throw Error("Record supporting evidence first.");if(!confirm("Record this founder decision against the exact displayed revision?"))return;await request("/decisions",{id:r.id,revision:r.revision,fingerprint:r.fingerprint,decision,evidence:e.value});await load();status("Decision recorded. No customer share or external action performed.");});a.append(b);}
 }
 const last=state.decisions.filter(d=>d.id===r.id).at(-1);if(["sop","proposal","document","service-package"].includes(r.kind)&&last?.decision===({sop:"publish-sop",proposal:"approve-proposal",document:"approve-document","service-package":"approve-service-package"}[r.kind])&&last.revision===r.revision){const b=make("button","Withdraw approved revision");b.onclick=()=>action(async()=>{const evidence=prompt("Reason for withdrawal");if(!evidence?.trim())return;await request("/decisions",{id:r.id,revision:r.revision,fingerprint:r.fingerprint,decision:"withdraw-"+r.kind,evidence});await load();status("Published revision withdrawn.");});a.append(b);}
 target.append(a);}
 if(!target.children.length)target.append(make("p","No revisions recorded."));
}
async function load(){try{state=await request("");$("#owner").hidden=false;render();renderTransformation();showCatalogue();showEmployees();showWorkforceReferences();}catch{state=null;$("#owner").hidden=true;}const target=$("#published");target.replaceChildren();try{const list=await request("/published-sops");for(const r of list){const a=make("article");a.append(make("strong",r.data.title+" · v"+r.revision));for(const [k,v] of Object.entries(r.data))a.append(make("p",title(k)+": "+v));target.append(a);}if(!list.length)target.append(make("p","No approved procedures published."));status(state?"Founder workspace ready. Fresh MFA required for changes.":"Published procedure access ready.");}catch(e){target.append(make("p","Published procedures unavailable."));status(state?"Founder workspace ready. Fresh MFA required for changes.":"Authorised session required.");}}
document.querySelectorAll("[data-kind]").forEach(b=>b.onclick=()=>{kind=b.dataset.kind;form();if(state)render();});
$("#clear").onclick=()=>form();
$("#draft").onsubmit=e=>{e.preventDefault();action(async()=>{const data=Object.fromEntries(new FormData(e.currentTarget));if(data.pricingEstimateReference==="")delete data.pricingEstimateReference;if(data.monthlyPricingEstimateReference==="")delete data.monthlyPricingEstimateReference;if(data.marginExceptionReason==="")delete data.marginExceptionReason;const draft={kind,id:selected?.id??null,expectedRevision:selected?.revision??0,data};const fingerprint=JSON.stringify(draft);if(pendingRequest?.fingerprint!==fingerprint)pendingRequest={fingerprint,id:crypto.randomUUID()};await request("/drafts",{...draft,requestId:pendingRequest.id});form();await load();status("New immutable revision saved.");});};
$("#grant").onsubmit=e=>{e.preventDefault();const data=new FormData(e.currentTarget);action(async()=>{if(!confirm("Record this employee access decision?"))return;await request("/employee-grants",{userId:data.get("userId"),enabled:data.get("enabled")==="true",departments:data.get("allDepartments")?null:data.getAll("departments")});await load();status("Employee access decision recorded.");});};
$("#search").onsubmit=e=>{e.preventDefault();const q=new FormData(e.currentTarget).get("q");action(async()=>{const results=await request("/knowledge-search?q="+encodeURIComponent(q));const box=$("#search-results");box.replaceChildren();for(const r of results){const a=make("article");a.append(make("strong",r.title+" · v"+r.revision),make("p",r.instructions),make("p","Success: "+r.successCriteria),make("p","Escalation: "+r.escalation));box.append(a);}if(!results.length)box.append(make("p","No approved matches."));});};
async function showReviewDue(){const box=$("#review-due");try{const rows=await request("/review-due");box.replaceChildren();for(const r of rows)box.append(make("p",r.title+" · v"+r.revision+" · "+r.reviewDate+" · "+r.status));if(!rows.length)box.append(make("p","No procedures due for review within 30 days."));}catch{box.textContent="Review reminders unavailable.";}}

function field(parent,label,type="text",value=""){const l=make("label",label),i=make(type==="textarea"?"textarea":"input");if(type!=="textarea")i.type=type;i.value=value;l.append(i);parent.append(l);return i;}
function criteriaRow(container,pilot){if(container.children.length>=12)return;const row=make("article");field(row,"Criterion");if(pilot){field(row,"Unit");field(row,"Baseline");field(row,"Target");const l=make("label","Target direction"),d=make("select");for(const [v,t] of [["at-least","Higher is better"],["at-most","Lower is better"]]){const o=make("option",t);o.value=v;d.append(o);}l.append(d);row.append(l);}else field(row,"Maximum points","number");const remove=make("button","Remove");remove.type="button";remove.onclick=()=>row.remove();row.append(remove);container.append(row);}
function chosenAssessment(){const v=$("#assessment-source").value;if(!v)throw Error("Select an exact current assessment revision.");const [id,revision,fingerprint]=v.split(":");return {id,revision:Number(revision),fingerprint};}
async function transformation(actionName,data){if(!confirm("Record this exact founder decision or measurement?"))return;await request("/transformation",{action:actionName,data});await load();status("Transformation record saved. No external action performed.");}
$("#add-rubric").onclick=()=>criteriaRow($("#rubric-criteria"),false);
$("#add-pilot").onclick=()=>criteriaRow($("#pilot-criteria"),true);
$("#approve-rubric").onclick=()=>action(()=>transformation("approve-rubric",{assessment:chosenAssessment(),tier:$("#rubric-tier").value,evidence:$("#rubric-evidence").value,criteria:[...$("#rubric-criteria").children].map(r=>{const [label,maxPoints]=[...r.querySelectorAll("input")].map(i=>i.value);return {label,maxPoints:Number(maxPoints)};})}));
$("#approve-pilot").onclick=()=>action(()=>transformation("approve-pilot",{assessment:chosenAssessment(),scope:$("#pilot-scope").value,evidence:$("#pilot-evidence").value,criteria:[...$("#pilot-criteria").children].map(r=>{const [label,unit,baseline,target]=[...r.querySelectorAll("input")].map(i=>i.value);return {label,unit,baseline,target,direction:r.querySelector("select").value};})}));
function renderTransformation(){
 const select=$("#assessment-source"),prior=select.value;select.replaceChildren();const blank=make("option","Select current assessment");blank.value="";select.append(blank);
 const records=new Map();for(const r of state.records)records.set(r.id,r);
 for(const r of records.values())if(r.kind==="assessment"){const d=state.decisions.filter(x=>x.id===r.id).at(-1),o=make("option",r.data.title+" · v"+r.revision+(d?.decision==="qualify-assessment"&&d.fingerprint===r.fingerprint?" · Qualified":" · Not qualified"));o.value=[r.id,r.revision,r.fingerprint].join(":");select.append(o);}
 select.value=[...select.options].some(o=>o.value===prior)?prior:"";
 const scorecards=$("#scorecards");scorecards.replaceChildren();
 for(const r of [...(state.assessmentRubrics||[])].reverse().slice(0,50)){
  const card=make("article");card.append(make("strong","Approved rubric · "+r.tier+" · assessment v"+r.assessment.revision));
  const inputs=r.criteria.map(c=>{const v=field(card,c.label+" (0–"+c.maxPoints+")","number");v.min=0;v.max=c.maxPoints;return {points:v,evidence:field(card,"Supporting evidence","textarea")};});
  const current=records.get(r.assessment.id);
  if(current?.fingerprint===r.assessment.fingerprint){const b=make("button","Record evidenced score");b.onclick=()=>action(()=>transformation("record-score",{rubricId:r.id,results:inputs.map(x=>({points:x.points.value===""?null:Number(x.points.value),evidence:x.evidence.value}))}));card.append(b);}else card.append(make("p","Assessment superseded — scoring locked."));
  for(const v of (state.assessmentScores||[]).filter(x=>x.rubricId===r.id).slice(-5)){card.append(make("p",v.score+" / "+v.max+" ("+v.percentage+"%) · "+v.status+" · "+v.at));}
  scorecards.append(card);
 }
 const pilots=$("#pilot-history");pilots.replaceChildren();const latest=new Map();for(const p of state.transformationPilots||[])latest.set(p.id,p);
 for(const p of [...latest.values()].reverse().slice(0,50)){
  const card=make("article");card.append(make("strong","Pilot · "+(records.get(p.assessment.id)?.data.title||p.assessment.id)+" · v"+p.revision+" · "+p.status),make("p",p.scope));
  for(const c of p.criteria)card.append(make("p",c.label+": baseline "+c.baseline+" "+c.unit+" → target "+c.target+" ("+c.direction+")"));
  for(const c of p.results||[])card.append(make("p",c.label+": "+c.actual+" "+c.unit+" · "+(c.passed?"PASS":"NOT MET")+" · "+c.evidence));
  if(["approved","measured","hold"].includes(p.status)){
   const inputs=p.criteria.map(c=>({actual:field(card,c.label+" observed "+c.unit),evidence:field(card,"Measurement evidence","textarea")}));
   const measure=make("button","Record measurement");measure.onclick=()=>action(()=>transformation("record-measurement",{pilotId:p.id,expectedRevision:p.revision,results:inputs.map(x=>({actual:x.actual.value,evidence:x.evidence.value}))}));card.append(measure);
   if(p.status==="measured"){
    const customer=field(card,"Customer acceptance evidence (founder-attested)","textarea"),evidence=field(card,"Founder rollout rationale","textarea"),b=make("button","Approve phased rollout");b.onclick=()=>action(()=>transformation("accept-rollout",{pilotId:p.id,expectedRevision:p.revision,customerAcceptance:customer.value,evidence:evidence.value}));card.append(b);
   }
   const close=make("button","Close without rollout");close.onclick=()=>action(async()=>{const evidence=prompt("Closure rationale");if(evidence?.trim())await transformation("close-pilot",{pilotId:p.id,expectedRevision:p.revision,evidence});});card.append(close);
  }
  if(p.postReview){card.append(make("p","Post-implementation review · "+p.postReview.provenance),make("p","Lessons: "+p.postReview.lessonsLearned));for(const x of p.postReview.results)card.append(make("p",x.label+": "+x.actual+" "+x.unit+" · "+(x.passed?"PASS":"NOT MET")));}
  if(["rollout-approved","post-review-hold"].includes(p.status)){
   const inputs=p.criteria.map(c=>({actual:field(card,c.label+" post-rollout "+c.unit),evidence:field(card,"Measurement evidence","textarea")}));
   const adoption=field(card,"Adoption evidence","textarea"),customer=field(card,"Customer feedback evidence","textarea"),lessons=field(card,"Lessons and remediation","textarea"),rollout=field(card,"Actual rollout evidence","textarea");
   const b=make("button","Record post-implementation review");b.onclick=()=>action(()=>transformation("post-implementation-review",{pilotId:p.id,expectedRevision:p.revision,adoptionEvidence:adoption.value,customerEvidence:customer.value,lessonsLearned:lessons.value,rolloutEvidence:rollout.value,results:inputs.map(x=>({actual:x.actual.value,evidence:x.evidence.value}))}));card.append(b);
  }
  const history=make("details");history.append(make("summary","Pilot revision history"));for(const v of (state.transformationPilots||[]).filter(x=>x.id===p.id)){history.append(make("p","v"+v.revision+" · "+v.status+" · "+v.at));}card.append(history);
  pilots.append(card);
 }
}
criteriaRow($("#rubric-criteria"),false);criteriaRow($("#pilot-criteria"),true);

async function showCatalogue(){const box=$("#service-catalogue");try{const rows=await request("/service-catalogue");box.replaceChildren();for(const r of rows){const a=make("article");a.append(make("strong",r.data.title+" · v"+r.revision),make("p",r.data.serviceCategory+" · "+r.data.pricingMode+" · review by "+r.data.validUntil),make("p","Includes: "+r.data.included),make("p","Limits: "+r.data.serviceLimits),make("p","Excludes: "+r.data.excluded));if(r.data.pricingMode==="fixed")a.append(make("p","Internal pre-tax rates: EC$"+r.data.offeredOneOffXcd+" one-off · EC$"+r.data.offeredMonthlyXcd+" monthly"));box.append(a);}if(!rows.length)box.append(make("p","No current approved packages. Drafts are not published prices."));}catch{box.textContent="Catalogue unavailable.";}}
async function showEmployees(){const box=$("#employee-list"),form=$("#grant");try{const v=await request("/employees");const sel=form.elements.userId;sel.replaceChildren();const empty=make("option","Select an existing employee");empty.value="";sel.append(empty);box.replaceChildren();for(const e of v.employees){const o=make("option",e.name+" · "+e.role);o.value=e.userId;sel.append(o);box.append(make("p",e.name+" · "+e.role+" · "+(e.grant?.enabled?(e.grant.departments?.join(", ")||"All departments (existing grant)"):"No access")));}for(const g of v.inactiveGrants){const o=make("option",g.userId+" · inactive (revoke only)");o.value=g.userId;sel.append(o);box.append(make("p",g.userId+" · inactive — effective access denied"));}const departments=form.elements.departments;departments.replaceChildren();for(const d of [...new Set(state.records.filter(r=>r.kind==="sop").map(r=>r.data.department))].sort()){const o=make("option",d);o.value=d;departments.append(o);}if(!v.employees.length)box.append(make("p","No eligible active employees."));}catch{box.textContent="Employee directory unavailable.";}}
async function showWorkforceReferences(){const box=$("#workforce-references");try{const r=await fetch("/api/agent/work-actions",{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error();const v=await r.json();box.replaceChildren();if(!Array.isArray(v.knowledgeReferences))throw Error();for(const t of v.knowledgeReferences){const a=make("article");a.append(make("strong",t.role+" · task "+t.taskId));for(const ref of t.references)a.append(make("p",ref.title+" · v"+ref.revision+" · review "+ref.reviewDate));if(!t.references.length)a.append(make("p","No matching approved procedure."));box.append(a);}if(!v.knowledgeReferences.length)box.append(make("p","No eligible active specialist review tasks."));}catch{box.textContent="Workforce knowledge references unavailable.";}}
form();load();showReviewDue();