import { classifyInformation, ModelInputBlocked, routeClassifiedTask } from "./information-classification.js";
import { localModelBaseURL } from "./model-route-policy.js";
/** Mandatory gate for all native model transports. This service has no cloud egress. */
export function classifiedLocalFetch(fetchImpl: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    if(typeof input!=="string" || !init || init.method!=="POST" || typeof init.body!=="string")throw new ModelInputBlocked();
    const u=new URL(input);
    if(!["/api/chat","/api/generate"].includes(u.pathname)||u.search||u.hash||u.username||u.password)throw new ModelInputBlocked();
    localModelBaseURL(u.origin,"native");
    let body: unknown;
    try {body=JSON.parse(init.body);} catch {throw new ModelInputBlocked();}
    // Body assembled by server includes prompt, retrieved evidence and instructions.
    // No caller label is accepted as declassification evidence.
    const decision=routeClassifiedTask(body,"internal",{localReady:true,cloudReady:false,cloudProviderApproved:false,cloudBudgetApproved:false,cloudBetterForTask:false});
    console.info("model-route",JSON.stringify({classification:decision.classification,reason:decision.reason,route:decision.route,policyVersion:"1.0.0"}));
    if(decision.route!=="local")throw new ModelInputBlocked();
    return fetchImpl(input,{...init,redirect:"error"});
  };
}
export function assertInspectableRequest(value: unknown): void {
  const r=classifyInformation(value,"internal");
  if(r.classification==="prohibited"||r.reason==="uninspectable-input")throw new ModelInputBlocked();
}
