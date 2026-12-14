import { decideModelRoute, type Classification, type ReleaseEvidence, type RoutingFacts, type ModelRoute } from "./model-route-policy.js";

type Origin = "internal" | "unknown" | "verified-public-source" | "approved-sanitised-release";
export type ClassificationResult = { classification: Classification; releaseEvidence: ReleaseEvidence; containsPrivateContext: boolean; reason: string };
export class ModelInputBlocked extends Error {
  constructor() { super("Model input blocked by information classification policy."); this.name = "ModelInputBlocked"; }
}
const secretField = /^(?:password|passwd|passphrase|api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|private[_-]?key|authorization|card[_-]?number|cvv|cvc|pin)$/i;
const secretText = /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})\b|\bBearer\s+[A-Za-z0-9._~+/=-]{12,}|\b(?:password|passwd|passphrase|api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret|cvv|cvc)\b\s*[:=]\s*["']?[^\s"',;}]{3,}/i;
const privateText = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|\b(?:confidential|private customer|customer record|medical record|payroll|bank account|national insurance|passport number|internal financial|employee record|non-disclosure)\b/i;
function cardLike(text: string): boolean {
  for (const match of text.matchAll(/(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g)) {
    const n = match[0].replace(/\D/g, "");
    if (n.length < 13 || n.length > 19 || /^(\d)\1+$/.test(n)) continue;
    let sum=0;
    for(let i=n.length-1;i>=0;i--){let v=Number(n[i]);if((n.length-i)%2===0){v*=2;if(v>9)v-=9;}sum+=v;}
    if(sum%10===0)return true;
  }
  return false;
}
/** Server-side provenance only. Never pass request-body labels into this function. */
export function classifyInformation(value: unknown, origin: Origin = "unknown"): ClassificationResult {
  const texts: string[] = [];
  let count=0, length=0, sensitive=false, unsupported=false, prohibited=false;
  const seen=new Set<object>();
  function visit(v: unknown, depth: number, key = "") {
    if (++count > 20000 || depth > 30) { unsupported=true; return; }
    if (v === null || v === undefined || typeof v === "boolean" || typeof v === "number") return;
    if (typeof v === "string") {
      length+=v.length;
      if(length>256*1024){unsupported=true;return;}
      if(secretField.test(key) && v.trim()) prohibited=true;
      const normalized=v.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g,"");
      if(secretText.test(normalized)||cardLike(normalized))prohibited=true;
      if(privateText.test(normalized))sensitive=true;
      texts.push(normalized);
      // Nested JSON (such as evidence and source excerpts) is inspected too.
      if(/^\s*[\[{]/.test(v)){try{visit(JSON.parse(v),depth+1);}catch{/* Plain text with braces remains scanned. */}}
      return;
    }
    if(typeof v !== "object" || seen.has(v as object)){unsupported=true;return;}
    seen.add(v as object);
    if(Array.isArray(v)) for(const item of v)visit(item,depth+1);
    else if(Object.getPrototypeOf(v)===Object.prototype || Object.getPrototypeOf(v)===null) {
      for(const [k,item] of Object.entries(v)) {
        if(secretField.test(k) && item!==null && item!==undefined && item!=="") prohibited=true;
        if(/^(?:attachments?|fileData|imageData|audioData|binary|images|filesBase64)$/i.test(k) && item!==null && item!==undefined) unsupported=true;
        visit(item,depth+1,k);
      }
    } else unsupported=true;
  }
  visit(value,0);
  if(prohibited)return {classification:"prohibited",releaseEvidence:"none",containsPrivateContext:true,reason:"restricted-data-detected"};
  if(unsupported)return {classification:"unknown",releaseEvidence:"none",containsPrivateContext:true,reason:"uninspectable-input"};
  if(sensitive||origin==="internal")return {classification:sensitive?"confidential":"private",releaseEvidence:"none",containsPrivateContext:true,reason:sensitive?"sensitive-indicator":"internal-provenance"};
  if(origin==="verified-public-source")return {classification:"public",releaseEvidence:origin,containsPrivateContext:false,reason:"trusted-public-provenance"};
  if(origin==="approved-sanitised-release")return {classification:"non-sensitive",releaseEvidence:origin,containsPrivateContext:false,reason:"trusted-release-provenance"};
  return {classification:"unknown",releaseEvidence:"none",containsPrivateContext:true,reason:"unverified-provenance"};
}
export function routeClassifiedTask(value: unknown, origin: Origin, facts: Omit<RoutingFacts,"classification"|"releaseEvidence"|"containsPrivateContext">): ClassificationResult & {route:ModelRoute} {
  const classification=classifyInformation(value,origin);
  return {...classification,route:classification.reason==="uninspectable-input"?"defer":decideModelRoute({...facts,...classification})};
}
