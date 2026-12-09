// Internal estimating only. No published price, quote, invoice or payment action.
const invalid=()=>Object.assign(new Error("Enter XCD amounts with up to two decimal places and a margin from 0 to 95%."),{status:400,publicMessage:"Enter XCD amounts with up to two decimal places and a margin from 0 to 95%."});
function cents(v){
 if(typeof v!=="string"||! /^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(v))throw invalid();
 const [whole,fraction=""]=v.split(".");
 return BigInt(whole)*100n+BigInt(fraction.padEnd(2,"0"));
}
const money=n=>String(n/100n)+"."+String(n%100n).padStart(2,"0");
export function calculateProposalCosting(data){
 const margin=cents(data.targetMarginPercent);
 if(margin>9500n)throw invalid();
 const oneOff=cents(data.oneOffCostXcd),monthly=cents(data.monthlyCostXcd);
 if(oneOff+monthly===0n)throw Object.assign(new Error("At least one delivery cost is required."),{status:400,publicMessage:"At least one delivery cost is required."});
 const denom=10000n-margin;
 const floor=cost=>(cost*10000n+denom-1n)/denom;
 return {currency:"XCD",status:"DRAFT_ONLY_NOT_APPROVED",oneOffCostXcd:money(oneOff),monthlyCostXcd:money(monthly),targetMarginPercent:money(margin),oneOffPriceFloorXcd:money(floor(oneOff)),monthlyPriceFloorXcd:money(floor(monthly)),taxIncluded:false,firstYearCostXcd:money(oneOff+12n*monthly),firstYearFloorXcd:money(floor(oneOff)+12n*floor(monthly))};
}
