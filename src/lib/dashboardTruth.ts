/**
 * Display-only dashboard trust helpers.
 * Never replace missing source observations with invented zeroes, currency or health.
 * Product authorization stays on the existing Hub server.
 */
export type MetricRecord = Record<string, unknown>;

export function numericMetric(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function countMetric(value: unknown): string {
  const number = numericMetric(value);
  if (number === null || !Number.isSafeInteger(number) || number < 0) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(number);
}

export function percentMetric(value: unknown): string {
  const number = numericMetric(value);
  if (number === null || number < 0 || number > 100) return "—";
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(number)}%`;
}

// Intl.NumberFormat accepts arbitrary three-letter strings, including ZZZ.
// Require a supported monetary currency and agreement among reported aliases.
const supportedCurrencies = new Set(
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("currency")
    : ["XCD", "USD", "GBP", "EUR", "CAD", "BBD", "JMD", "TTD"],
);
export function summaryCurrency(metrics: MetricRecord): string | null {
  const codes = new Set<string>();
  for (const input of [metrics.currencyCode, metrics.currency, metrics.currency_code]) {
    if (input === undefined || input === null) continue;
    if (typeof input !== "string") return null;
    const code = input.trim().toUpperCase();
    if (!code) continue;
    if (!/^[A-Z]{3}$/.test(code) || !supportedCurrencies.has(code)) return null;
    codes.add(code);
  }
  return codes.size === 1 ? Array.from(codes)[0] : null;
}

export function moneyMetric(value: unknown, metrics: MetricRecord): string {
  const amount = numericMetric(value);
  const currency = summaryCurrency(metrics);
  if (amount === null || !currency) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount);
}

export function openJobsMetric(jobsByStatus: unknown): number | null {
  if (!jobsByStatus || typeof jobsByStatus !== "object" || Array.isArray(jobsByStatus)) return null;
  const entries = Object.entries(jobsByStatus);
  if (entries.length === 0) return null;
  let total = 0;
  for (const [status, value] of entries) {
    const count = numericMetric(value);
    if (count === null || !Number.isSafeInteger(count) || count < 0) return null;
    if (!/^(?:resolved|closed|complete|completed|paid|cancelled|canceled)$/i.test(status.trim())) total += count;
  }
  return Number.isSafeInteger(total) ? total : null;
}

// Allow small clock skew, but never treat arbitrarily future-dated data as live.
export function isFreshSourceTimestamp(value: unknown, now = Date.now()): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return false;
  const at = Date.parse(value);
  return Number.isFinite(at) && Number.isFinite(now) && now - at <= 30000 && at - now <= 5000;
}

export function hasUsableSummary(summary: { status: string; metrics?: MetricRecord } | undefined): boolean {
  if (!summary || summary.status !== "ok" || !summary.metrics) return false;
  return Object.entries(summary.metrics).some(([key, value]) => {
    if (/^(currency|currencycode|currency_code|generatedat|updatedat|sourcereportedat)$/i.test(key)) return false;
    if (numericMetric(value) !== null) return true;
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    return Object.values(value).some(item => numericMetric(item) !== null);
  });
}

export function connectionCopy(
  visibleCount: number, usableCount: number, hasDashboard: boolean, hasError: boolean,
): string {
  if (hasError) return "Dashboard check failed. Current app data availability is unknown.";
  if (!hasDashboard) return "Checking authorized application data.";
  if (visibleCount === 0) return "No applications are enabled for this workspace.";
  if (usableCount === 0) return "No enabled application returned a usable data summary.";
  if (usableCount === visibleCount) return "All enabled app data summaries responded. This does not confirm service uptime.";
  return `${usableCount} of ${visibleCount} enabled apps returned usable data summaries. This is not an uptime check.`;
}


// Commercial portfolio is a different ledger from existing cash-flow data.
// All amounts are integer minor units, explicitly currency-separated.
export function commercialPortfolioRows(m: MetricRecord): Array<{label:string;value:string}> {
  const status=m.commercialPortfolioStatus;
  if(status===undefined)return [];
  const unknown=[{label:"Verified project margins",value:"—"}];
  if(status!=="complete"&&status!=="partial")return unknown;
  const counts=[m.commercialProjectCount,m.commercialVerifiedProjectCount,m.commercialPendingProjectCount,m.commercialReconciliationRequiredCount];
  if(!counts.every(v=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0))return unknown;
  const [total,verified,pending,reconcile]=counts as number[];
  if(total!==verified+pending+reconcile||(status==="complete")!==(total===verified))return unknown;
  const rows=[{label:"Projects verified",value:countMetric(verified)+" / "+countMetric(total)}];
  if(reconcile)rows.push({label:"Needs reconciliation",value:countMetric(reconcile)});
  if(pending)rows.push({label:"Awaiting final review",value:countMetric(pending)});
  for(const [suffix,currency] of [["Xcd","XCD"],["Usd","USD"]]){
    const revenue=m["commercialVerifiedRevenue"+suffix+"Minor"],cost=m["commercialVerifiedCost"+suffix+"Minor"],margin=m["commercialVerifiedMargin"+suffix+"Minor"];
    if(revenue===null&&cost===null&&margin===null)continue;
    if(!verified||typeof revenue!=="number"||typeof cost!=="number"||typeof margin!=="number"||
       ![revenue,cost,margin].every(Number.isSafeInteger)||revenue<0||cost<0||revenue-cost!==margin)return unknown;
    rows.push({label:"Verified margin "+currency,value:moneyMetric(margin/100,{currency})});
    rows.push({label:"Recognised project revenue "+currency,value:moneyMetric(revenue/100,{currency})});
    rows.push({label:"Verified project cost "+currency,value:moneyMetric(cost/100,{currency})});
  }
  return rows;
}

export function openPipelineRows(value: unknown): Array<{label:string;value:string}> | null {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const p=value as Record<string,unknown>;
  const counts=[p.openCount,p.classifiedCount,p.unclassifiedCount];
  if(!counts.every(v=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0))return null;
  const [open,classified,unknown]=counts as number[];
  if(open!==classified+unknown||!["complete","partial"].includes(String(p.status))||(p.status==="complete")!==(unknown===0))return null;
  const money=[p.xcdMinor,p.usdMinor];
  if(!money.every(v=>v===null||(typeof v==="number"&&Number.isSafeInteger(v)&&v>=0)))return null;
  if(open===0 ? money.some(v=>v!==0) : classified===0 ? money.some(v=>v!==null) : money.every(v=>v===null))return null;
  const rows=[{label:"Open opportunities",value:countMetric(open)},{label:"Unclassified estimates",value:countMetric(unknown)}];
  for(const [i,currency] of ["XCD","USD"].entries())rows.push({label:"Classified open estimates "+currency,value:moneyMetric(money[i]===null?null:(money[i] as number)/100,{currency})});
  return rows;
}

export function settlementDashboardRows(value:unknown,expectedJobs:unknown):Array<{label:string;value:string}>|null {
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,any>;
 const integer=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
 if(v.version!==1||!["complete","partial"].includes(v.status)||![v.jobCount,v.classifiedCount,v.reconciliationCount].every(integer)
    ||v.jobCount!==v.classifiedCount+v.reconciliationCount||v.jobCount!==numericMetric(expectedJobs)||(v.status==="complete")!==(v.reconciliationCount===0)
    ||!v.currencies||typeof v.currencies!=="object"||Array.isArray(v.currencies))return null;
 const rows=[{label:"Classified job positions",value:countMetric(v.classifiedCount)},{label:"Jobs requiring reconciliation",value:countMetric(v.reconciliationCount)}];
 let classified=0;
 const amounts=[["grossMinor","Gross recorded payments"],["refundMinor","Approved refunds"],["netReceivedMinor","Net recorded payments"],["invoiceStageValueMinor","Adjusted invoice-stage value"],["invoiceStageCreditMinor","Invoice-stage credits"],["invoiceStageOutstandingMinor","Invoice-stage outstanding"],["overpaidMinor","Overpayments"],["preInvoiceNetMinor","Pre-invoice net receipts"],["cancelledNetMinor","Cancelled-job net receipts"]];
 for(const currency of ["XCD","USD"]){
   const group=v.currencies[currency];
   if(group===null) {if(v.jobCount===0)return null;continue;}
   if(!group||typeof group!=="object"||!["jobs","invoiceStageJobs","dispatchConfirmedJobs",...amounts.map(([key])=>key)].every(k=>integer(group[k])))return null;
   if(group.jobs>v.jobCount||group.invoiceStageJobs>group.jobs||group.dispatchConfirmedJobs>group.invoiceStageJobs
      ||group.grossMinor-group.refundMinor!==group.netReceivedMinor||group.invoiceStageOutstandingMinor>group.invoiceStageValueMinor
      ||group.overpaidMinor>group.netReceivedMinor||group.preInvoiceNetMinor+group.cancelledNetMinor>group.netReceivedMinor
      ||(!group.jobs&&Object.values(group).some(n=>n!==0)))return null;
   classified+=group.jobs;
   rows.push({label:"Invoice-stage jobs "+currency,value:countMetric(group.invoiceStageJobs)},{label:"Confirmed invoice dispatches "+currency,value:countMetric(group.dispatchConfirmedJobs)});
   for(const [key,label] of amounts)rows.push({label:label+" "+currency,value:moneyMetric(group[key]/100,{currency})});
 }
 if(classified!==v.classifiedCount)return null;
 return rows;
}
