import {calculateProposalCosting} from "./proposal-costing.mjs";
import {requireCommercialFloor} from "./commercial-margin-guard.mjs";
const fail=(status,message)=>Object.assign(Error(message),{status,publicMessage:message});
const money=v=>{if(typeof v!=="string"||! /^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(v))throw fail(400,"Enter explicit XCD amounts with at most two decimals.");const [a,b=""]=v.split(".");return BigInt(a)*100n+BigInt(b.padEnd(2,"0"));};
const today=()=>new Date(Date.now()-4*3600000).toISOString().slice(0,10);
export function currentCommercial(s,ref){
 const [id,revision,fingerprint,...rest]=String(ref||"").split(":");
 if(rest.length||! /^[A-Za-z0-9_-]{1,128}$/.test(id||"")||! /^[1-9][0-9]{0,5}$/.test(revision||"")||! /^[a-f0-9]{64}$/.test(fingerprint||""))throw fail(400,"Select an exact commercial policy revision.");
 const r=s.records.filter(x=>x.id===id).at(-1),d=s.decisions.filter(x=>x.id===id).at(-1);
 if(!r||r.kind!=="commercial"||r.revision!==Number(revision)||r.fingerprint!==fingerprint||d?.decision!=="approve-commercial"||d.fingerprint!==fingerprint)throw fail(409,"Current approved commercial policy required.");
 return r;
}
export function packageCosting(data){
 if(!["fixed","quote-only"].includes(data.pricingMode))throw fail(400,"Select fixed prices or quote-only.");
 if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(data.validUntil)||!Number.isFinite(Date.parse(data.validUntil))||new Date(data.validUntil).toISOString().slice(0,10)!==data.validUntil||data.validUntil<today())throw fail(400,"Enter a current price review date.");
 if(!/^(?:0|[1-9][0-9]?)$/.test(data.minimumMonths)||Number(data.minimumMonths)>60)throw fail(400,"Minimum term must be 0–60 months.");
 if(data.pricingMode==="quote-only"){
  for(const k of ["oneOffCostXcd","monthlyCostXcd","targetMarginPercent","offeredOneOffXcd","offeredMonthlyXcd"])if(data[k]!=="not-set")throw fail(400,"Quote-only pricing fields must be not-set; use customer-specific costing.");
  return null;
 }
 requireCommercialFloor(data);
 const c=calculateProposalCosting(data),one=money(data.offeredOneOffXcd),monthly=money(data.offeredMonthlyXcd);
 if(one+monthly===0n||one<money(c.oneOffPriceFloorXcd)||monthly<money(c.monthlyPriceFloorXcd))throw fail(409,"Fixed rates must meet the entered cost and margin floors.");
 if(monthly>0n&&Number(data.minimumMonths)<1)throw fail(400,"Recurring fixed-price packages require an explicit minimum term.");
 if(monthly===0n&&Number(data.minimumMonths)!==0)throw fail(400,"A one-off fixed-price package must use zero recurring months.");
 return {...c,evidenceProvenance:"owner-entered cost basis; no public price or quote"};
}
export function activeServiceCatalogue(s){
 const latest=new Map();for(const r of s.records)if(r.kind==="service-package")latest.set(r.id,r);
 const result=[];
 for(const r of latest.values()){
  const d=s.decisions.filter(x=>x.id===r.id).at(-1);
  if(d?.decision!=="approve-service-package"||d.fingerprint!==r.fingerprint||r.data.validUntil<today())continue;
  try{const source=currentCommercial(s,r.data.commercialReference);if(source.fingerprint!==r.sourceRevisions?.commercial)continue;}catch(e){if(e.publicMessage)continue;throw e;}
  result.push({id:r.id,revision:r.revision,fingerprint:r.fingerprint,data:r.data,costing:r.costing??null,approvedAt:d.createdAt});
 }
 return result;
}

export function validateProposalPackage(s,data){
 const ref=data.servicePackageReference;
 if(ref===undefined||ref==="bespoke")return null;
 const p=activeServiceCatalogue(s).find(r=>[r.id,r.revision,r.fingerprint].join(":")===ref);
 if(!p||p.data.commercialReference!==data.commercialReference)throw fail(409,"Select a current approved package under the same commercial policy.");
 if(p.data.pricingMode==="fixed"){
  for(const k of ["offeredOneOffXcd","offeredMonthlyXcd"])if(money(data[k])!==money(p.data[k]))throw fail(409,"Use exact approved package prices or choose a bespoke proposal.");
  for(const k of ["oneOffCostXcd","monthlyCostXcd","targetMarginPercent"])if(money(data[k])<money(p.data[k]))throw fail(409,"Package cost and margin basis cannot be reduced.");
 }
 if(Number(p.data.minimumMonths)>0&&money(data.offeredMonthlyXcd)===0n)throw fail(409,"The selected package requires recurring service.");
 return {id:p.id,revision:p.revision,fingerprint:p.fingerprint,title:p.data.title,minimumMonths:Number(p.data.minimumMonths),pricingMode:p.data.pricingMode};
}
