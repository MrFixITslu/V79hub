import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ClipboardCheck, RefreshCw } from "lucide-react";

type Preview = { pending: Array<{ id: string; summary: string; targetSystem: string }>; total: number; returned: number };

export function parseApprovalPreview(value: unknown): Preview | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (v.mode !== "decision-only" || v.executionEnabled !== false || v.auditIntegrity !== "verified" ||
      v.offset !== 0 || v.pageSize !== 100 || !Array.isArray(v.proposals) || v.proposals.length > 100 ||
      !Number.isSafeInteger(v.totalProposals) || (v.totalProposals as number) < v.proposals.length ||
      v.proposals.length !== Math.min(100, v.totalProposals as number)) return null;
  const pending: Preview["pending"] = [];
  const ids = new Set<string>();
  for (const item of v.proposals) {
    if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id) ||
        typeof item.summary !== "string" || typeof item.targetSystem !== "string" ||
        !["pending","approved","rejected","expired"].includes(item.status)) return null;
    ids.add(item.id);
    if (item.status === "pending") pending.push({id:item.id,summary:item.summary.slice(0,180),targetSystem:item.targetSystem.slice(0,40)});
  }
  return { pending, total:v.totalProposals as number, returned:v.proposals.length };
}

/** Existing owner approval API remains authoritative. This preview does not submit or decide proposals. */
export function OwnerApprovalPreview({ onOpen }: { onOpen: () => void }) {
  const [data,setData] = useState<Preview|null>(null);
  const [busy,setBusy] = useState(true);
  const [unavailable,setUnavailable] = useState(false);
  const active = useRef<AbortController|null>(null);
  const refresh = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    active.current?.abort();
    const c = new AbortController();
    active.current = c;
    setData(null);setBusy(true);setUnavailable(false);
    const timeout=window.setTimeout(()=>c.abort("timeout"),8000);
    try {
      const response = await fetch("/api/agent/proposals",{method:"GET",credentials:"same-origin",cache:"no-store",signal:c.signal});
      if (!response.ok) throw Error("Approval preview unavailable");
      const next = parseApprovalPreview(await response.json());
      if (!next) throw Error("Unverified approval preview");
      if (!c.signal.aborted && active.current===c) setData(next);
    } catch {
      if (active.current===c) {setData(null);setUnavailable(true);}
    } finally {
      window.clearTimeout(timeout);
      if (active.current===c) {active.current=null;setBusy(false);}
    }
  },[]);
  useEffect(()=>{
    const visibility=()=>{
      if(document.visibilityState==="hidden"){active.current?.abort();active.current=null;setData(null);setBusy(false);return;}
      void refresh();
    };
    void refresh();
    window.addEventListener("focus",visibility);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{active.current?.abort();active.current=null;window.removeEventListener("focus",visibility);document.removeEventListener("visibilitychange",visibility);};
  },[refresh]);
  return <section className="v79-unified-panel" aria-labelledby="unified-approval-heading">
    <div className="v79-section-heading"><div><h2 id="unified-approval-heading">Pending approvals</h2><p>AI Workforce · verified owner inbox</p></div>
      <button type="button" className="v79-preview-refresh" aria-label="Refresh approval preview" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={15}/></button>
    </div>
    {busy && <p className="v79-unified-muted" role="status">Checking the owner inbox…</p>}
    {unavailable && <p className="v79-unified-muted" role="status">Approval preview unavailable. Open the owner inbox to review.</p>}
    {data && <div className="v79-approval-preview" aria-live="polite">
      <p className="v79-unified-muted">{data.pending.length} pending {data.total>data.returned ? "in the first "+data.returned+" proposals" : "in the returned inbox"}.</p>
      {data.pending.slice(0,3).map(item=><div key={item.id} className="v79-approval-preview-row"><ClipboardCheck size={17} aria-hidden="true"/><div><strong>{item.summary}</strong><small>{item.targetSystem} · Review required</small></div></div>)}
      {data.pending.length===0 && <p className="v79-unified-muted">No pending proposals in this response.</p>}
    </div>}
    <button type="button" className="v79-text-button" onClick={onOpen}>Open approval inbox <ArrowUpRight size={15}/></button>
    <p className="v79-unified-muted">Read-only preview. Other application approvals are not included.</p>
  </section>;
}
