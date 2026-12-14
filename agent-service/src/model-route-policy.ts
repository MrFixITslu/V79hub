/**
 * Internal task policy. Classification and release evidence must be assigned
 * by trusted server-side producers, not by a request body or model output.
 * This module does not grant egress, create a cloud client, or declassify data.
 */
export type Classification = "public" | "non-sensitive" | "private" | "confidential" | "unknown" | "prohibited";
export type ReleaseEvidence = "verified-public-source" | "approved-sanitised-release" | "none";
export type ModelRoute = "local" | "cloud" | "defer" | "reject";
export interface RoutingFacts {
  classification?: Classification;
  releaseEvidence?: ReleaseEvidence;
  containsPrivateContext?: boolean;
  localReady: boolean;
  cloudReady: boolean;
  cloudProviderApproved: boolean;
  cloudBudgetApproved: boolean;
  cloudBetterForTask: boolean;
}
export function decideModelRoute(f: RoutingFacts): ModelRoute {
  if (f.classification === "prohibited") return "reject";
  const exportEligible = !f.containsPrivateContext && (
    (f.classification === "public" && f.releaseEvidence === "verified-public-source") ||
    (f.classification === "non-sensitive" && f.releaseEvidence === "approved-sanitised-release")
  );
  const cloudAllowed = exportEligible && f.cloudReady === true &&
    f.cloudProviderApproved === true && f.cloudBudgetApproved === true;
  if (cloudAllowed && (f.cloudBetterForTask === true || f.localReady !== true)) return "cloud";
  return f.localReady === true ? "local" : "defer";
}
/** Private worker never accepts a global cloud provider or an external model endpoint. */
export function assertPrivateProvider(provider: string): void {
  if (provider !== "ollama") throw new Error("Private workforce requires local Ollama; cloud worker must be separate.");
}
export function localModelBaseURL(raw: string, api: "native" | "openai"): string {
  const u = new URL(raw);
  const localHosts = new Set(["workforce-model", "ollama", "localhost", "127.0.0.1", "[::1]"]);
  if (u.protocol !== "http:" || !localHosts.has(u.hostname) || u.port !== "11434" ||
      u.username || u.password || u.search || u.hash ||
      !["/", api === "openai" ? "/v1" : "/"].includes(u.pathname.replace(/\/+$/, "") || "/")) {
    throw new Error("Private workforce model endpoint must be an approved local Ollama service.");
  }
  if (api === "openai" && !/^\/v1\/?$/.test(u.pathname)) throw new Error("Local OpenAI-compatible endpoint requires /v1.");
  return u.origin + (api === "openai" ? "/v1" : "");
}
export function localModelName(raw: string): string {
  const name = raw.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.\/:-]{0,127}$/.test(name) ||
      /(?:^|[-:/])cloud(?:$|[-:/])/i.test(name)) throw new Error("Local model name required.");
  return name;
}
