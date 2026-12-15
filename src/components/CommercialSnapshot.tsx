import { websiteAdminUrl } from "../lib/appLaunch";
import { ArrowUpRight, Users, ClipboardList, ShieldCheck } from "lucide-react";
import type { EcosystemApp } from "../types";
import { appLaunchUrl } from "../lib/appLaunch";
import { countMetric, numericMetric, isFreshSourceTimestamp, commercialPortfolioRows, openPipelineRows, settlementDashboardRows } from "../lib/dashboardTruth";

type Source = { status: string; sourceReportedAt?: string | null; metrics?: Record<string, unknown> };
type Sources = Partial<Record<"tiquet"|"ffpro"|"marketing"|"website"|"pos", Source>>;
export function freshMetrics(source?: Source, now = Date.now()): Record<string,unknown> | null {
  return source?.status === "ok" && isFreshSourceTimestamp(source.sourceReportedAt,now) &&
    source.metrics && typeof source.metrics==="object" && !Array.isArray(source.metrics) ? source.metrics : null;
}
export function serviceStatusSnapshot(metrics: Record<string,unknown> | null): Array<{label:string;value:string}> | null {
  if (!metrics) return null;
  const total=numericMetric(metrics.jobs);
  const statuses=metrics.jobsByStatus;
  if (total===null || !Number.isSafeInteger(total) || total<0 || !statuses || typeof statuses!=="object" || Array.isArray(statuses)) return null;
  const rows=Object.entries(statuses);
  const counts=rows.map(([,n])=>numericMetric(n));
  if (rows.length>50 || rows.some(([k])=>!k.trim()||k.length>80) ||
      counts.some(n=>n===null||!Number.isSafeInteger(n)||n<0) ||
      counts.reduce<number>((sum,n)=>sum+(n??0),0)!==total) return null;
  return rows.map(([label,n])=>({label,value:countMetric(n)}));
}
function SourceLink({apps,id,label}:{apps:EcosystemApp[];id:string;label:string}) {
  const app=apps.find(item=>item.id===id);
  const url=app ? appLaunchUrl(app) : id==="app-website" ? websiteAdminUrl() : null;
  return url ? <a className="v79-text-button" href={url} target={id==="app-website" ? "_self" : "_blank"} rel="noopener noreferrer">{label} <ArrowUpRight size={15}/></a> : null;
}
export function CommercialSnapshot({sources,apps,platformOwner}:{sources:Sources;apps:EcosystemApp[];platformOwner:boolean}) {
  const assigned=(id:string)=>apps.some(app=>app.id===id);
  const t=assigned("app-tiquet") ? freshMetrics(sources.tiquet) : null;
  const m=assigned("app-marketing") ? freshMetrics(sources.marketing) : null;
  const f=assigned("app-ffpro") ? freshMetrics(sources.ffpro) : null;
  const w=platformOwner ? freshMetrics(sources.website) : null;
  const service=serviceStatusSnapshot(t);
  const settlement=t?settlementDashboardRows(t.settlement,t.jobs):null;
  const portfolio=f ? commercialPortfolioRows(f) : [];
  const openPipeline=w?openPipelineRows(w.openPipeline):null;
  const websiteCounts=w ? [{label:"New leads",value:countMetric(w.newLeads)},{label:"Qualified or meeting scheduled",value:countMetric(w.qualifiedLeads)},{label:"Proposal sent or negotiation",value:countMetric(w.proposalsSent)},{label:"Won or converted",value:countMetric(w.wonCustomers)}] : [];
  return <div className="v79-bottom-grid">
    <section className="v79-unified-panel" aria-labelledby="commercial-snapshot-heading">
      <div className="v79-section-heading"><div><h2 id="commercial-snapshot-heading">Commercial snapshot</h2><p>Independent source records, not a combined transaction funnel.</p></div><ClipboardList size={20} aria-hidden="true"/></div>
      {assigned("app-tiquet") && <div className="v79-source-snapshot"><h3>Tiquet · current job status</h3>
        {service===null ? <p className="v79-unified-muted">Job status totals unavailable or not reconciled.</p> : service.length===0 ? <p className="v79-unified-muted">No jobs reported.</p> :
        <dl className="v79-snapshot-values">{service.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>}
        {settlement?<><h3>Tiquet · classified settlement positions</h3><dl className="v79-snapshot-values">{settlement.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl><p className="v79-unified-muted">Classified jobs only. Invoice-stage figures are current adjusted positions, not the original invoice document values. Pre-invoice receipts are not necessarily deposits; recorded payments are not proof of bank settlement. Do not add to FFPRO revenue.</p></>:<p className="v79-unified-muted">Job status is not an invoice or payment balance. Reconciled billing totals are not supplied by this summary.</p>}
        <SourceLink apps={apps} id="app-tiquet" label="Open service jobs"/></div>}
      {platformOwner&&<div className="v79-source-snapshot"><h3>Website · CRM stage observations</h3>
        {websiteCounts.length ? <dl className="v79-snapshot-values">{websiteCounts.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl> : <p className="v79-unified-muted">CRM stage observations unavailable.</p>}
        {openPipeline?<><dl className="v79-snapshot-values">{openPipeline.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl><p className="v79-unified-muted">Classified open estimates only; not committed or recognised revenue. Unclassified amounts are excluded.</p></>:<p className="v79-unified-muted">These source counts are not a reconciled open funnel. Open pipeline value is unavailable: the legacy estimate total includes won records and does not identify each estimate's currency.</p>}
        <SourceLink apps={apps} id="app-website" label="Review Website CRM pipeline"/></div>}
      {assigned("app-ffpro") && <div className="v79-source-snapshot"><h3>FFPRO · verified project portfolio</h3>
        {portfolio.length ? <dl className="v79-snapshot-values">{portfolio.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl> : <p className="v79-unified-muted">Project portfolio not reported by this source.</p>}
        <p className="v79-unified-muted">Amounts cover verified FFPRO projects only, separated by currency. Do not add these to POS sales or historical commitments.</p>
        <SourceLink apps={apps} id="app-ffpro" label="Review finance and projects"/></div>}
      {!assigned("app-tiquet")&&!assigned("app-ffpro")&&<p className="v79-unified-muted">No assigned commercial reporting sources.</p>}
      <p className="v79-unified-muted">Cross-system lifecycle totals require verified record links. Unlinked records are never merged.</p>
    </section>
    <section className="v79-unified-panel" aria-labelledby="customer-snapshot-heading">
      <div className="v79-section-heading"><div><h2 id="customer-snapshot-heading">Customer 360 · source overview</h2><p>Customer and enquiry visibility by authorised application.</p></div><Users size={20} aria-hidden="true"/></div>
      <dl className="v79-snapshot-values">
        {assigned("app-tiquet")&&<div><dt>Tiquet service client records</dt><dd>{countMetric(t?.clients)}</dd></div>}
        {assigned("app-marketing")&&<div><dt>Marketing customer records</dt><dd>{countMetric(m?.customers)}</dd></div>}
        {platformOwner&&<><div><dt>Website CRM leads</dt><dd>{countMetric(w?.totalLeads)}</dd></div><div><dt>Website follow-ups due</dt><dd>{countMetric(w?.followUpsDue)}</dd></div></>}
      </dl>
      <SourceLink apps={apps} id="app-tiquet" label="Open service customers"/>
      <SourceLink apps={apps} id="app-marketing" label="Open Marketing CRM"/>
      {platformOwner&&<SourceLink apps={apps} id="app-website" label="Open Website CRM"/>}
      <p className="v79-unified-muted"><ShieldCheck size={14} aria-hidden="true"/> Source totals may overlap. Individual customer profiles are not joined here.</p>
    </section>
  </div>;
}
