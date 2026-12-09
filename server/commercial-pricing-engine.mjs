// Private commercial estimate arithmetic. Trusted rate records must come from Tiquet.
// This module does not authorise a quote, persist a record or publish a price.
const fail=message=>{throw Object.assign(new Error(message),{status:400,publicMessage:message});};
const decimal=(value,label,max=9999999999n)=>{
 if(typeof value!=="string"||!/^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(value))fail("Invalid "+label+".");
 const [a,b=""]=value.split(".");const n=BigInt(a)*100n+BigInt(b.padEnd(2,"0"));
 if(n>max)fail("Out of range "+label+".");return n;
};
const money=n=>{const sign=n<0n?"-":"";const a=n<0n?-n:n;return sign+(a/100n)+"."+String(a%100n).padStart(2,"0");};
const ceil=(n,d)=>(n+d-1n)/d;
const identifier=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const day=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join("|")===keys.slice().sort().join("|");
export function calculateCommercialEstimate(input, trustedRates){
 const fields=["workDate","staff","expenses","contingencyPercent","minimumMarginPercent","targetMarginPercent","upperMarginPercent","offeredPriceXcd","annualBenefitXcd","annualCustomerOtherCostsXcd","valueEvidence"];
 const hasPeriod=Boolean(input&&Object.hasOwn(input,"billingPeriod"));
 if(!exact(input,hasPeriod?[...fields,"billingPeriod"]:fields)||hasPeriod&&!["one-off","monthly"].includes(input.billingPeriod))fail("Invalid estimate fields or billing period.");
 const billingPeriod=hasPeriod?input.billingPeriod:"one-off";
 if(!day(input.workDate)||!Array.isArray(input.staff)||input.staff.length<1||input.staff.length>100||!Array.isArray(trustedRates)||trustedRates.length>1000)fail("Invalid staff or work date.");
 const seen=new Set();
 const lines=input.staff.map(s=>{
  if(!exact(s,["staffId","hours"])||!identifier(s.staffId)||seen.has(s.staffId))fail("Invalid or duplicate staff.");
  seen.add(s.staffId);
  const hours=decimal(s.hours,"hours",1000000n);
  if(hours===0n)fail("Staff hours must be positive.");
  const matches=trustedRates.filter(r=>r.staffId===s.staffId&&day(r.effectiveFrom)&&r.effectiveFrom<=input.workDate&&(r.effectiveTo===null||(day(r.effectiveTo)&&input.workDate<r.effectiveTo)));
  if(matches.length!==1||!identifier(matches[0].rateId)||matches[0].currency!=="XCD")fail("Exactly one verified effective Tiquet rate is required.");
  const r=matches[0],rate=decimal(r.hourlyRateXcd,"internal hourly rate");
  if(rate===0n)fail("Zero staff rate requires separate policy; estimate unavailable.");
  return {staffId:s.staffId,rateId:r.rateId,effectiveFrom:r.effectiveFrom,effectiveTo:r.effectiveTo,hours:money(hours),hourlyRateXcd:money(rate),labourCostXcd:money(ceil(rate*hours,100n))};
 });
 const labour=lines.reduce((n,l)=>n+decimal(l.labourCostXcd,"labour cost"),0n);
 const categories=["software","travel","materials","other"];
 if(!exact(input.expenses,categories))fail("Invalid expense categories.");
 const expenses=Object.fromEntries(categories.map(k=>[k,money(decimal(input.expenses[k],k))]));
 const direct=labour+categories.reduce((n,k)=>n+decimal(expenses[k],k),0n);
 const contingency=decimal(input.contingencyPercent,"contingency",10000n);
 const allowance=ceil(direct*contingency,10000n),cost=direct+allowance;
 if(cost===0n||cost>9999999999n)fail("Invalid total cost.");
 const low=decimal(input.minimumMarginPercent,"minimum margin",5000n),target=decimal(input.targetMarginPercent,"target margin",5000n),high=decimal(input.upperMarginPercent,"upper margin",5000n);
 if(low<3500n||low>target||target>high)fail("Margin references must be ordered within 35–50%.");
 const floor=m=>ceil(cost*10000n,10000n-m);
 const price=decimal(input.offeredPriceXcd,"offered price"),benefit=decimal(input.annualBenefitXcd,"annual customer benefit"),customerCosts=decimal(input.annualCustomerOtherCostsXcd,"annual customer other costs");
 if(price===0n)fail("Offered price must be positive.");
 if(typeof input.valueEvidence!=="string"||input.valueEvidence.length>4000)fail("Invalid value evidence.");
 const profit=price-cost,annualPrice=billingPeriod==="monthly"?price*12n:price,investment=annualPrice+customerCosts;
 const under35=profit*10000n<price*3500n,over50=profit*10000n>price*5000n;
 const disposition=profit<0n?"STRATEGIC_INVESTMENT_APPROVAL_REQUIRED":under35?"FOUNDER_EXCEPTION_REQUIRED":over50?"VALUE_JUSTIFICATION_REQUIRED":price<floor(low)?"BELOW_SELECTED_REFERENCE":"STANDARD_REVIEW_REQUIRED";
 return {version:1,...(hasPeriod?{billingPeriod}:{}),currency:"XCD",status:"DRAFT_ONLY_NOT_APPROVED",taxIncluded:false,workDate:input.workDate,staff:lines,expenses,labourCostXcd:money(labour),directCostXcd:money(direct),contingencyPercent:money(contingency),contingencyCostXcd:money(allowance),totalCostXcd:money(cost),minimumMarginPercent:money(low),targetMarginPercent:money(target),upperMarginPercent:money(high),minimumPriceXcd:money(floor(low)),targetPriceXcd:money(floor(target)),maximumReferencePriceXcd:money(floor(high)),offeredPriceXcd:money(price),grossProfitXcd:money(profit),grossMarginPercent:money(profit*10000n/price),annualBenefitXcd:money(benefit),annualCustomerOtherCostsXcd:money(customerCosts),firstYearNetBenefitXcd:money(benefit-investment),estimatedCustomerRoiPercent:money((benefit-investment)*10000n/investment),valueEvidence:input.valueEvidence.trim(),disposition,requiresValueEvidence:over50&&!input.valueEvidence.trim()};
}
