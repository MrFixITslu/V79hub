import {createHash} from "node:crypto";
// Canonical object ordering survives PostgreSQL JSONB round trips.
const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const fail=()=>Object.assign(Error("Complete reviewed offer terms are required; issue a newly reviewed proposal revision."),{status:409,publicMessage:"Complete reviewed offer terms are required; issue a newly reviewed proposal revision."});
export function requireDisplayedTerms(offer){
 const text=offer?.assumptionsAndTaxTreatment;
 if(offer?.displayTermsVersion!==2||typeof text!=="string"||!text.trim()||text.length>4000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))throw fail();
}
export function customerOffer(record){
 const data=record?.data,offer={displayTermsVersion:2,kind:record?.kind,title:data?.title,revision:record?.revision,scope:data?.scope,exclusions:data?.exclusions,currency:"XCD",oneOffPrice:data?.offeredOneOffXcd,monthlyPrice:data?.offeredMonthlyXcd,taxIncluded:false,assumptionsAndTaxTreatment:data?.assumptionsAndTaxTreatment,...(record?.servicePackage?{packageTitle:record.servicePackage.title,minimumMonths:record.servicePackage.minimumMonths}:{})};
 if(record?.kind!=="proposal")throw fail();
 requireDisplayedTerms(offer);return offer;
}
export function customerOfferDigest(record){return createHash("sha256").update(canonical(customerOffer(record))).digest("hex");}
export function acceptedOfferMatches(acceptance,record){
 if(!acceptance?.offer)return false;
 const expected=customerOfferDigest(record);
 return acceptance.offerDigest===expected&&createHash("sha256").update(canonical(acceptance.offer)).digest("hex")===expected;
}
