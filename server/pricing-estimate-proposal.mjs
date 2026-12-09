import {proposalMarginException} from "./commercial-margin-guard.mjs";
const fail=message=>{throw Object.assign(Error(message),{status:409,publicMessage:message});};
const amount=v=>{if(typeof v!=="string"||!/^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(v))fail("Invalid estimate-linked amount.");const [a,b=""]=v.split(".");return BigInt(a)*100n+BigInt(b.padEnd(2,"0"));};
function bindPeriod(ref,snapshot,cost,price,margin,period,exception){
 if(!ref||!snapshot||snapshot.reference!==ref||snapshot.calculation?.status!=="DRAFT_ONLY_NOT_APPROVED"||snapshot.calculation.currency!=="XCD"||(snapshot.calculation.billingPeriod??"one-off")!==period)fail("Exact saved "+period+" pricing estimate unavailable.");
 const c=snapshot.calculation;
 if(amount(cost)!==amount(c.totalCostXcd)||amount(price)!==amount(c.offeredPriceXcd))fail("Proposal costs and offer must match the exact saved "+period+" estimate.");
 if(amount(margin)!==amount(c.minimumMarginPercent))fail("Use the saved estimate minimum margin as the proposal approval floor.");
 if(["FOUNDER_EXCEPTION_REQUIRED","STRATEGIC_INVESTMENT_APPROVAL_REQUIRED"].includes(c.disposition)&&!exception)fail("Below-floor offers require the separate founder exception workflow before proposal integration.");
 if(c.requiresValueEvidence)fail("Document customer value before linking an above-reference offer.");
 return {reference:snapshot.reference,estimateId:snapshot.estimateId,revision:snapshot.revision,evidenceProvenance:"saved-rate-snapshot; owner-entered effort and expenses",planningTargetMarginPercent:c.targetMarginPercent};
}
export function bindPricingEstimate(data,snapshot,monthlySnapshot=null){
 const oneRef=data.pricingEstimateReference,monthRef=data.monthlyPricingEstimateReference;
 if(!oneRef&&!monthRef)fail("Exact saved pricing estimate unavailable.");
 if(oneRef&&monthRef&&oneRef===monthRef)fail("One-off and monthly estimates must be distinct.");
 const exception=data.marginExceptionReason===undefined?null:proposalMarginException(data);
 let one=null,month=null;
 if(oneRef)one=bindPeriod(oneRef,snapshot,data.oneOffCostXcd,data.offeredOneOffXcd,data.targetMarginPercent,"one-off",exception?.periods.some(p=>p.period==="one-off"));
 else if(amount(data.oneOffCostXcd)!==0n||amount(data.offeredOneOffXcd)!==0n)fail("One-off costs and offer require a separate one-off estimate.");
 if(monthRef)month=bindPeriod(monthRef,monthlySnapshot,data.monthlyCostXcd,data.offeredMonthlyXcd,data.targetMarginPercent,"monthly",exception?.periods.some(p=>p.period==="monthly"));
 else if(amount(data.monthlyCostXcd)!==0n||amount(data.offeredMonthlyXcd)!==0n)fail("Recurring costs and offer require a separate monthly estimate.");
 return month?{...(one??{}),monthly:month}:one;
}
