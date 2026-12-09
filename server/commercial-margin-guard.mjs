// All new quotes use the approved minimum. Exceptions are decisions, not edited floors.
const fail=(status,message)=>{throw Object.assign(Error(message),{status,publicMessage:message});};
const amount=v=>{if(typeof v!=="string"||!/^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(v))fail(400,"Enter exact XCD amounts and margin.");const [a,b=""]=v.split(".");return BigInt(a)*100n+BigInt(b.padEnd(2,"0"));};
export function requireCommercialFloor(data){
 const floor=amount(data.targetMarginPercent);
 if(floor<3500n||floor>9500n)fail(409,"The approval floor must be at least 35%; use an explicit founder exception rather than lowering it.");
 return floor;
}
export function proposalMarginException(data){
 const floor=requireCommercialFloor(data),periods=[];
 for(const [period,ck,pk] of [["one-off","oneOffCostXcd","offeredOneOffXcd"],["monthly","monthlyCostXcd","offeredMonthlyXcd"]]){
  const cost=amount(data[ck]),price=amount(data[pk]);
  if(cost===0n&&price===0n)continue;
  const profit=price-cost;
  if(price===0n||profit*10000n<price*3500n)periods.push({period,classification:profit<0n?"STRATEGIC_INVESTMENT":"BELOW_35"});
  else if(profit*10000n<price*floor)fail(409,"Offer is below the selected approval floor; revise the estimate to a justified floor of at least 35%.");
 }
 const reason=data.marginExceptionReason;
 if(!periods.length){if(reason!==undefined)fail(400,"An exception rationale is only valid for an actual below-35% offer.");return null;}
 if(typeof reason!=="string"||!reason.trim()||reason.length>4000)fail(409,"A below-35% offer needs a documented founder exception rationale and separate approval.");
 return {status:"FOUNDER_EXCEPTION_REQUIRED",periods,rationale:reason.trim()};
}
export function requireExactMarginApproval(record,decisions,ownerId){
 const actual=proposalMarginException(record.data);
 const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
 if(stable(actual)!==stable(record.marginException??null))fail(409,"Margin exception or costing changed; prepare a new reviewed proposal revision.");
 if(actual&&!decisions.some(d=>d.id===record.id&&d.revision===record.revision&&d.fingerprint===record.fingerprint&&d.actorUserId===ownerId&&d.decision==="approve-margin-exception"&&typeof d.evidence==="string"&&d.evidence.trim()&&Array.isArray(d.advisoryReviews)&&d.advisoryReviews.map(x=>x.role).join(",")==="finance,ceo"))fail(409,"Separate founder margin exception approval of the exact reviewed revision is required.");
 return actual;
}
