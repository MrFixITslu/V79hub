import { websiteAdminUrl } from "../lib/appLaunch";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Headphones,
  Megaphone,
  RefreshCw,
  Globe,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import "../workspace.css";
import "../unified-dashboard.css";
import { EcosystemApp, User, ViewState } from "../types";
import { appLaunchUrl } from "../lib/appLaunch";
import { canAccessHubView } from "../lib/hubNavigation";
import { ModuleBoundary } from "./ModuleBoundary";
import { SuiteShortcuts } from "./SuiteShortcuts";
import { OwnerApprovalPreview } from "./OwnerApprovalPreview";
import { CommercialSnapshot } from "./CommercialSnapshot";
import { CustomerRecordOverview } from "./CustomerRecordOverview";
import { countMetric, percentMetric, moneyMetric, numericMetric, summaryCurrency, openJobsMetric, hasUsableSummary, connectionCopy, commercialPortfolioRows, isFreshSourceTimestamp } from "../lib/dashboardTruth";

type ProductKey = "pos" | "ffpro" | "tiquet" | "marketing" | "academy" | "website";
const productKeys: ProductKey[] = ["pos","ffpro","tiquet","marketing","academy","website"];
type ProductStatus = "ok" | "needs_setup" | "unavailable" | "misconfigured" | "restricted" | "not_enabled" | "not_configured";

interface ProductSummary {
  status: ProductStatus;
  httpStatus?: number;
  metrics?: Record<string, any>;
  generatedAt?: string | null;
  sourceReportedAt?: string | null;
  error?: string | null;
}

interface DashboardSummary {
  generatedAt: string;
  apps: Partial<Record<ProductKey, ProductSummary>>;
}

interface HubOverviewProps {
  ecosystemApps: EcosystemApp[];
  onNavigate: (view: ViewState) => void;
  user: User;
  organizationName?: string;
}

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const appCards: Array<{
  key: ProductKey;
  id: string;
  shortName: string;
  title: string;
  category: string;
  fallback: string;
  icon: typeof Wallet;
  iconClass: string;
  accent: string;
  accentSoft: string;
  border: string;
  description: string;
  metrics: (m: Record<string, any>) => Array<{ label: string; value: string }>;
}> = [
  {
    key: "tiquet",
    id: "app-tiquet",
    shortName: "Tiquet",
    title: "V79 Digital Tiquet",
    category: "Service operations",
    fallback: "https://tiquet.v79sl.com",
    icon: Headphones,
    iconClass: "text-[#62c7ff]",
    accent: "#0A86FF",
    accentSoft: "from-[#0A86FF]/24 to-[#0A86FF]/5",
    border: "hover:border-[#0A86FF]/65",
    description: "Customers, tickets, service delivery and team activity.",
    metrics: (m) => [
      { label: "Open jobs", value: countMetric(openJobsMetric(m.jobsByStatus)) },
      { label: "Total jobs", value: countMetric(m.jobs) },
      { label: "Clients", value: countMetric(m.clients) },
      { label: "Team", value: countMetric(m.teamMembers) },
    ],
  },
  {
    key: "ffpro",
    id: "app-ffpro",
    shortName: "FFPRO",
    title: "FFPRO by V79",
    category: "Financial intelligence",
    fallback: "https://ffpro.v79sl.com",
    icon: Wallet,
    iconClass: "text-[#a78bfa]",
    accent: "#8b5cf6",
    accentSoft: "from-[#8b5cf6]/24 to-[#8b5cf6]/5",
    border: "hover:border-[#8b5cf6]/65",
    description: "Cash flow, budgets, goals and business financial visibility.",
    metrics: (m) => [
      { label: "MTD net", value: moneyMetric(m.currentMonthNet, m) },
      { label: "Income", value: moneyMetric(m.currentMonthIncome, m) },
      { label: "Transactions", value: countMetric(m.transactionCount) },
      ...commercialPortfolioRows(m),
    ],
  },
  {
    key: "marketing",
    id: "app-marketing",
    shortName: "Marketing",
    title: "V79 Digital Marketing",
    category: "Growth engine",
    fallback: "https://marketing.v79sl.com",
    icon: Megaphone,
    iconClass: "text-[#ff9a3d]",
    accent: "#FF7A00",
    accentSoft: "from-[#FF7A00]/24 to-[#FF7A00]/5",
    border: "hover:border-[#FF7A00]/65",
    description: "Campaigns, customer pipeline, content and marketing analytics.",
    metrics: (m) => [
      { label: "Active campaigns", value: countMetric(m.activeCampaigns) },
      { label: "Scheduled posts", value: countMetric(m.scheduledPosts) },
      { label: "Published posts", value: countMetric(m.publishedPosts) },
      { label: "All campaigns", value: countMetric(m.campaigns) },
      { label: "Social accounts", value: countMetric(m.connectedSocialAccounts) },
      { label: "Customers", value: countMetric(m.customers) },
      { label: "AI credits", value: countMetric(m.aiCreditsRemaining) },
    ],
  },
  {
    key: "academy",
    id: "app-academy",
    shortName: "Academy",
    title: "V79 Digital Academy",
    category: "Learning and capability",
    fallback: "https://academy.v79sl.com/",
    icon: GraduationCap,
    iconClass: "text-[#52e6c2]",
    accent: "#10B981",
    accentSoft: "from-[#10B981]/24 to-[#10B981]/5",
    border: "hover:border-[#10B981]/65",
    description: "Learning progress, course access and certifications.",
    metrics: (m) => [
      { label: "Enrolled", value: countMetric(m.enrolledCourses) },
      { label: "Progress", value: percentMetric(m.overallProgressPercent) },
      { label: "Certificates", value: countMetric(m.certificates) },
    ],
  },
  {
    key: "pos",
    id: "app-v79pos",
    shortName: "V79 POS",
    title: "V79 Digital POS",
    category: "Commerce",
    fallback: "https://pos.v79sl.com",
    icon: CreditCard,
    iconClass: "text-[#ff6b72]",
    accent: "#EF4444",
    accentSoft: "from-[#EF4444]/24 to-[#EF4444]/5",
    border: "hover:border-[#EF4444]/65",
    description: "Sales, stock, purchasing and register operations.",
    metrics: (m) => [
      { label: "30d revenue", value: moneyMetric(m.revenue30d, m) },
      { label: "30d sales", value: countMetric(m.sales30d) },
      { label: "Open POs", value: countMetric(m.openPurchaseOrders) },
    ],
  },
  {
    key: "website", id: "app-website", shortName: "Website Admin", title: "V79 Digital Website Admin",
    category: "CRM and leads", fallback: "", icon: Globe,
    iconClass: "text-[#0ea5e9]", accent: "#0ea5e9", accentSoft: "from-[#0ea5e9]/24 to-[#0ea5e9]/5", border: "hover:border-[#0ea5e9]/65",
    description: "Website enquiries, CRM pipeline and follow-up activity.",
    metrics: (m) => [
      { label: "CRM leads", value: countMetric(m.totalLeads) },
      { label: "New leads", value: countMetric(m.newLeads) },
      { label: "Won customers", value: countMetric(m.wonCustomers) },
      { label: "Follow-ups due", value: countMetric(m.followUpsDue) },
      { label: "Form enquiries", value: countMetric(m.leadSync?.totalFormLeads) },
    ],
  },
];

function statusMeta(summary?: ProductSummary) {
  if (!summary) return { label: "Unknown", dot: "bg-slate-500", text: "text-slate-400", score: 0 };
  if (summary.status === "ok" && !isFreshSourceTimestamp(summary.sourceReportedAt)) return { label: "Stale / unverified", dot: "bg-amber-400", text: "text-amber-300", score: 0 };
  if (summary.status === "ok" && hasUsableSummary(summary)) return { label: "Data available", dot: "bg-emerald-400", text: "text-emerald-300", score: 100 };
  if (summary.status === "ok") return { label: "No metrics", dot: "bg-slate-500", text: "text-slate-400", score: 0 };
  if (summary.status === "restricted") return { label: "Restricted", dot: "bg-slate-400", text: "text-slate-300", score: 55 };
  if (summary.status === "not_enabled") return { label: "Not enabled", dot: "bg-slate-600", text: "text-slate-500", score: 15 };
  if (summary.status === "not_configured") return { label: "Not connected", dot: "bg-slate-500", text: "text-slate-400", score: 30 };
  if (summary.status === "needs_setup") return { label: "Ready to activate", dot: "bg-amber-400", text: "text-amber-300", score: 70 };
  if (summary.status === "misconfigured") return { label: "Needs attention", dot: "bg-amber-400", text: "text-amber-300", score: 45 };
  return { label: "Unavailable", dot: "bg-rose-400", text: "text-rose-300", score: 20 };
}

function ProductCard({card,ecosystemApps,summaryValue,rawSummary}:{
 card:(typeof appCards)[number];ecosystemApps:EcosystemApp[];summaryValue?:ProductSummary;rawSummary?:ProductSummary;
}){
              const app = ecosystemApps.find(app=>app.id===card.id||app.shortName===card.shortName);
              const summary = summaryValue;
              const meta = statusMeta(rawSummary);
              const metrics = card.metrics(summary?.metrics || {});
              const launchUrl = card.key === "website" && !app ? websiteAdminUrl() : appLaunchUrl(app, card.fallback);
              const Icon = card.icon;
              return (
                <a href={launchUrl || undefined} target={launchUrl && card.key !== "website" ? "_blank" : undefined}
                  rel={launchUrl ? "noopener noreferrer" : undefined} aria-disabled={!launchUrl}
                  className="v79-app-card" data-product={card.key}>
                  <div className="v79-card-top"><span className="v79-product-icon"><Icon size={23} /></span><span className="v79-status" data-status={meta.label === "Stale / unverified" ? "misconfigured" : meta.label === "No metrics" ? "unknown" : summary?.status || "unknown"}><span />{meta.label}</span></div>
                  <div className="v79-card-title"><h3>{card.shortName}</h3><span>{card.category}</span></div>
                  <p className="v79-card-description">{card.description}</p>
                  <dl className="v79-card-metrics">{metrics.map((metric) => <div key={metric.label}><dt>{metric.label}</dt><dd data-long={metric.value.length > 8} title={metric.value}>{summary?.status === "ok" ? metric.value : "—"}</dd></div>)}</dl>
                  <div className="v79-card-source" title={summary?.sourceReportedAt || "Source timestamp unavailable"}>
                    {summary?.sourceReportedAt && Number.isFinite(Date.parse(summary.sourceReportedAt))
                      ? `Product reported ${new Date(summary.sourceReportedAt).toLocaleString("en-GB", { timeZone:"America/St_Lucia", day:"2-digit",month:"short",hour:"2-digit", minute:"2-digit", second:"2-digit" })} AST` : "Product source timestamp unavailable"}
                  </div>
                  <div className="v79-card-footer"><span>{launchUrl ? "Ready to open" : app?.accessMessage || "Setup pending"}</span><span className="v79-open">{launchUrl ? "Open app" : "Unavailable"}<ArrowUpRight size={17} /></span></div>
                </a>
              );
}

export function HubOverview({
  ecosystemApps,
  onNavigate,
  user,
  organizationName = "V79 Digital",
}: HubOverviewProps) {
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  const pendingInvalidation = useRef(false);
  const fastRequests = useRef(new Map<ProductKey, AbortController>());
  const fastPending = useRef(new Set<ProductKey>());
  const versions = useRef(new Map<ProductKey, number>());
  const sequence = useRef(0);
  const [activity, setActivity] = useState<Array<{key:ProductKey; label:string; before:string; after:string; at:string}>>([]);
  const previousMetrics = useRef(new Map<ProductKey, Map<string,string>>());
  const resetFast = useCallback(() => {
    for (const req of fastRequests.current.values()) req.abort();
    fastRequests.current.clear(); fastPending.current.clear(); versions.current.clear();
  }, []);

  const loadDashboard = useCallback(async (): Promise<void> => {
    if (activeRequest.current) return; // Never overlap automatic or manual requests.
    const controller = new AbortController();
    activeRequest.current = controller;
    const version = ++sequence.current;
    for (const key of productKeys) if (!fastRequests.current.has(key)) versions.current.set(key, version);
    setLoading(true);
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 12000);
    try {
      const response = await fetch("/api/dashboard/summary", { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Dashboard data unavailable");
      const data = await response.json();
      if (controller.signal.aborted || activeRequest.current !== controller) return;
      setDashboard(current => {
        const apps = {...current?.apps};
        for (const key of productKeys) if (versions.current.get(key) === version) apps[key] = data.apps?.[key];
        return {generatedAt:data.generatedAt,apps};
      });
      setLoadError("");
    } catch {
      if ((!timedOut && controller.signal.aborted) || activeRequest.current !== controller) return;
      setDashboard(current => {
        if (!current) return null;
        const apps = {...current.apps};
        for (const key of productKeys) if (versions.current.get(key) === version) delete apps[key];
        return {...current,apps};
      }); // A failed refresh must not display an old result as live.
      setLoadError("Current dashboard data is unavailable. Try refreshing.");
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setLoading(false);
        if (pendingInvalidation.current && document.visibilityState !== "hidden") {
          pendingInvalidation.current = false;
          void loadDashboard();
        }
      }
    }
  }, []);

  const refreshProduct = useCallback(async (product: ProductKey) => {
    if (document.visibilityState === "hidden") return;
    if (fastRequests.current.has(product)) { fastPending.current.add(product); return; }
    const controller = new AbortController();
    fastRequests.current.set(product,controller);
    const version=++sequence.current;
    versions.current.set(product,version);
    const timeout=window.setTimeout(()=>controller.abort(),7000);
    try {
      const response=await fetch("/api/dashboard/summary?product="+encodeURIComponent(product),{cache:"no-store",signal:controller.signal});
      if (!response.ok) throw Error("Source unavailable");
      const data=await response.json();
      if (controller.signal.aborted || versions.current.get(product)!==version) return;
      setDashboard(current=>({generatedAt:data.generatedAt,apps:{...current?.apps,[product]:data.apps?.[product]}}));
    } catch {
      if (versions.current.get(product)===version) setDashboard(current=>current?({...current,apps:{...current.apps,[product]:{status:"unavailable"}}}):current);
    } finally {
      window.clearTimeout(timeout);
      if (fastRequests.current.get(product)===controller) {
        fastRequests.current.delete(product);
        if(fastPending.current.delete(product))void refreshProduct(product);
      }
    }
  }, []);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "hidden") {
        activeRequest.current?.abort();
        activeRequest.current = null;
        resetFast();
        previousMetrics.current.clear(); setActivity([]);
        setDashboard(null);
        return;
      }
      void loadDashboard();
    };
    const invalidate = (event: Event) => {
      if (document.visibilityState === "hidden") return;
      const product = (event as CustomEvent).detail;
      if (productKeys.includes(product)) { void refreshProduct(product); return; }
      if (activeRequest.current) pendingInvalidation.current = true;
      else void loadDashboard();
    };
    window.addEventListener("v79:dashboard-invalidated", invalidate);
    refreshWhenVisible();
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "hidden") void loadDashboard();
    }, 5000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
      window.removeEventListener("v79:dashboard-invalidated", invalidate);
      pendingInvalidation.current = false;
      activeRequest.current?.abort();
      activeRequest.current = null;
      resetFast();
    };
  }, [loadDashboard,refreshProduct,resetFast]);

  const appFor = (id: string, shortName: string) =>
    ecosystemApps.find((app) => app.id === id || app.shortName === shortName);
  const visibleAppCards = appCards.filter((card) => card.key === "website" ? user.platformOperator === true : Boolean(appFor(card.id, card.shortName)));
  const visibleKeys = new Set(visibleAppCards.map((card) => card.key));

  // Display only fresh, verified source metrics. Missing timestamps are not proof of freshness.
  const summaries = dashboard?.apps && Object.fromEntries(Object.entries(dashboard.apps)
    .filter(([key]) => visibleKeys.has(key as ProductKey)).map(([key,summary])=>{
    if (summary?.status==="ok" && statusMeta(summary).label==="Stale / unverified") return [key,{...summary,status:"unavailable",metrics:{}}];
    return [key,summary];
  })) as DashboardSummary["apps"]|undefined;
  useEffect(()=>{
    if (!dashboard) return;
    const changes:Array<{key:ProductKey;label:string;before:string;after:string;at:string}>=[];
    for(const card of appCards){
      if (card.key === "website" ? !user.platformOperator : !ecosystemApps.some(app => app.id === card.id || app.shortName === card.shortName)) {
        previousMetrics.current.delete(card.key);
        continue;
      }
      const summary=dashboard.apps[card.key];
      if(!summary||statusMeta(summary).label!=="Data available"){previousMetrics.current.delete(card.key);continue;}
      let now:Map<string,string>;
      try{now=new Map(card.metrics(summary.metrics||{}).map(m=>[m.label,m.value]));}
      catch{previousMetrics.current.delete(card.key);continue;}
      const prior=previousMetrics.current.get(card.key);
      if(prior)for(const [label,after] of now){const before=prior.get(label);if(before&&before!=="—"&&after!=="—"&&before!==after)changes.push({key:card.key,label,before,after,at:summary.sourceReportedAt!});}
      previousMetrics.current.set(card.key,now);
    }
    if(changes.length)setActivity(current=>[...changes.reverse(),...current].slice(0,12));
  },[dashboard,user.platformOperator,ecosystemApps]);
  const ffpro = summaries?.ffpro?.metrics || {};
  const tiquet = summaries?.tiquet?.metrics || {};
  const marketing = summaries?.marketing?.metrics || {};
  const academy = summaries?.academy?.metrics || {};
  const pos = summaries?.pos?.metrics || {};
  const availableSummaryCount = visibleAppCards.filter((card) => hasUsableSummary(summaries?.[card.key])).length;

  const openJobs = useMemo(() => openJobsMetric(tiquet.jobsByStatus), [tiquet.jobsByStatus]);

  const actions = useMemo(() => {
    const result: Array<{ title: string; detail: string; key: ProductKey }> = [];
    if (summaries?.ffpro?.status === "ok" && numericMetric(ffpro.currentMonthNet) !== null && Number(ffpro.currentMonthNet) < 0) {
      result.push({
        title: "Monthly cash flow needs attention",
        detail: summaryCurrency(ffpro)
          ? `Expenses exceed income by ${moneyMetric(Math.abs(Number(ffpro.currentMonthNet)), ffpro)} this month.`
          : "Expenses exceed income this month; source currency is unavailable.",
        key: "ffpro",
      });
    }
    if (summaries?.tiquet?.status === "ok" && openJobs !== null && openJobs > 0) {
      result.push({
        title: `${whole.format(openJobs)} open service job${openJobs === 1 ? "" : "s"}`,
        detail: "Review ownership and service deadlines in V79 Digital Tiquet.",
        key: "tiquet",
      });
    }
    if (summaries?.marketing?.status === "ok" && numericMetric(marketing.activeCampaigns) === 0) {
      result.push({
        title: "No active marketing campaign",
        detail: "Marketing is connected, but there is no active campaign right now.",
        key: "marketing",
      });
    }
    if (summaries?.pos?.status === "ok" && numericMetric(pos.openPurchaseOrders) !== null && Number(pos.openPurchaseOrders) > 0) {
      result.push({
        title: "Purchase orders require follow-up",
        detail: `${countMetric(pos.openPurchaseOrders)} POS purchase order(s) are still open.`,
        key: "pos",
      });
    }
    return result.slice(0, 5);
  }, [
    summaries,
    ffpro.currentMonthNet,
    openJobs,
    marketing.activeCampaigns,
    pos.openPurchaseOrders,
  ]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const lastUpdated = dashboard?.generatedAt
    ? new Date(dashboard.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "-";
  const attentionLabel = loadError
    ? "Dashboard update failed"
    : !dashboard
      ? "Checking app signals"
      : visibleAppCards.length === 0
        ? "No enabled applications"
      : actions.length === 0
        ? "No new action alerts"
        : `${actions.length} item${actions.length === 1 ? "" : "s"} need attention`;

  const metricCards = [
    {
      key: "pos",
      label: "Sales · last 30 days",
      value: summaries?.pos?.status === "ok" ? moneyMetric(pos.revenue30d, pos) : "—",
      detail: summaries?.pos?.status === "ok"
        ? (summaryCurrency(pos) ? `${countMetric(pos.sales30d)} completed sales · ${summaryCurrency(pos)}` : "POS currency not reported")
        : "Awaiting POS data",
      icon: CreditCard,
      color: "text-[#ff6b72]",
      glow: "from-[#EF4444]/20 to-transparent",
    },
    {
      key: "ffpro",
      label: "Net cash flow · this month",
      value: summaries?.ffpro?.status === "ok" ? moneyMetric(ffpro.currentMonthNet, ffpro) : "—",
      detail: summaries?.ffpro?.status === "ok" ? `${countMetric(ffpro.transactionCount)} transactions this period${summaryCurrency(ffpro) ? "" : " · currency unknown"}` : "Awaiting finance data",
      icon: Wallet,
      color: "text-[#a78bfa]",
      glow: "from-[#8b5cf6]/22 to-transparent",
    },
    {
      key: "tiquet",
      label: "Open service jobs",
      value: summaries?.tiquet?.status === "ok" && openJobs !== null ? whole.format(openJobs) : "—",
      detail: summaries?.tiquet?.status === "ok" ? `Current workload · ${countMetric(tiquet.clients)} clients` : "Awaiting service data",
      icon: Headphones,
      color: "text-[#62c7ff]",
      glow: "from-[#0A86FF]/22 to-transparent",
    },
    {
      key: "marketing",
      label: "Active campaigns",
      value: summaries?.marketing?.status === "ok" ? countMetric(marketing.activeCampaigns) : "—",
      detail: summaries?.marketing?.status === "ok" ? `${countMetric(marketing.scheduledPosts)} scheduled · ${countMetric(marketing.publishedPosts)} published` : "Awaiting marketing data",
      icon: Megaphone,
      color: "text-[#ff9a3d]",
      glow: "from-[#FF7A00]/22 to-transparent",
    },
    {
      key: "tiquet",
      label: "Service clients",
      value: summaries?.tiquet?.status === "ok" ? countMetric(tiquet.clients) : "—",
      detail: "Tiquet client records · not an active-client count",
      icon: Headphones,
      color: "text-[#62c7ff]",
      glow: "",
    },
    {
      key: "academy",
      label: "Course enrolments",
      value: summaries?.academy?.status === "ok" ? countMetric(academy.enrolledCourses) : "—",
      detail: "Academy enrolled courses",
      icon: GraduationCap,
      color: "text-[#52e6c2]",
      glow: "",
    },
    {
      key: "pos",
      label: "Critical replenishment",
      value: summaries?.pos?.status === "ok" ? countMetric(pos.criticalReplenishmentItems) : "—",
      detail: "POS reorder recommendations: order now, stockout risk or stocked out",
      icon: AlertTriangle,
      color: "text-[#ff6b72]",
      glow: "",
    },
  ] as const;
  const visibleMetricCards = metricCards.filter((metric) => visibleKeys.has(metric.key));

  return (
    <div className="v79-workspace">
      <div className="v79-dashboard hub-dashboard">
        <section className="v79-hero" aria-labelledby="workspace-welcome">
          <div className="v79-hero-copy">
            <div className="v79-eyebrow"><Sparkles size={16} aria-hidden="true" /> VISION79 BUSINESS WORKSPACE</div>
            <h1 id="workspace-welcome">Unified Hub</h1>
            <p>{greeting}{user.fullName ? `, ${user.fullName.trim().split(/\s+/)[0]}` : ""}. Manage your business across the Vision79 suite.</p>
            <div className="v79-hero-actions">
              {canAccessHubView("connections", user) && <button type="button" onClick={() => onNavigate("connections")} className="v79-primary">Explore my apps <ArrowUpRight size={18} /></button>}
              <span>{organizationName}</span>
              {user.platformOperator === true && canAccessHubView("admin", user) && <button type="button" className="v79-secondary" onClick={() => onNavigate("admin")}>Platform Administration</button>}
            </div>
          </div>
          <aside className="v79-focus" aria-label="Workspace activity summary">
            <div className="v79-eyebrow"><span className="v79-focus-dot" /> TODAY’S FOCUS</div>
            <h2>{attentionLabel}</h2>
            <p>From available app reports. Missing data is never an all-clear.</p>
            <div className="v79-focus-footer">
              <span>Hub checked <strong>{lastUpdated}</strong></span>
              <button type="button" onClick={() => void loadDashboard()} aria-label="Refresh dashboard" title="Refresh dashboard" className="v79-refresh">
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </aside>
        </section>

        {loadError && <div className="v79-error" role="alert"><AlertTriangle size={20} />{loadError}</div>}

        <section className="v79-performance" aria-labelledby="workspace-performance">
          <div className="v79-section-heading"><div><h2 id="workspace-performance">Performance overview</h2><p>Connected product metrics, with their own reporting periods.</p></div><span className="v79-section-note"><Activity size={16} />{availableSummaryCount} of {visibleAppCards.length} sources reporting</span></div>
          <div className="v79-kpi-grid">{visibleMetricCards.map((metric) => {
            const Icon = metric.icon;
            const summary = summaries?.[metric.key];
            const meta = statusMeta(summary);
            return <article key={metric.key+":"+metric.label} className="v79-kpi" data-product={metric.key}>
              <div className="v79-kpi-top"><span className="v79-product-icon"><Icon size={19} /></span><span className="v79-status" data-status={meta.label === "No metrics" ? "unknown" : summary?.status || "unknown"}><span />{meta.label}</span></div>
              <h3>{metric.label}</h3><div className="v79-kpi-value" data-long={metric.value.length > 8} title={metric.value}>{metric.value}</div><p>{metric.detail}</p>
            </article>;
          })}</div>
        </section>

        <div className="v79-unified-middle">
          <section className="v79-unified-panel" aria-labelledby="unified-apps-heading">
            <div className="v79-section-heading"><div><h2 id="unified-apps-heading">My Apps</h2><p>Your connected applications and workspace tools.</p></div></div>
            <SuiteShortcuts apps={ecosystemApps} user={user} onNavigate={onNavigate} />
          </section>
        <section className="v79-attention" aria-labelledby="workspace-activity">
          <div className="v79-section-heading"><div><h2 id="workspace-activity">Today · Operations</h2><p>Verified metric changes observed in this dashboard session.</p></div><span className="v79-count">{activity.filter(item=>visibleKeys.has(item.key)).length}</span></div>
          <div className="v79-action-list" aria-live="polite">{activity.filter(item=>visibleKeys.has(item.key)).map((item,index)=>
            <div key={item.at+item.key+item.label+index} className="v79-action" data-product={item.key}><Activity size={20}/><div><h3>{appCards.find(card=>card.key===item.key)?.shortName}: {item.label}</h3><p>{item.before} → {item.after} · {new Date(item.at).toLocaleTimeString("en-GB",{timeZone:"America/St_Lucia",hour:"2-digit",minute:"2-digit",second:"2-digit"})} AST</p></div></div>)}
            {activity.filter(item=>visibleKeys.has(item.key)).length===0 && <div className="v79-empty"><Activity size={20}/><h3>No metric changes observed yet</h3><p>Changes will appear when connected applications report updated values.</p></div>}
          </div>
        </section>
          {user.platformOperator === true && canAccessHubView("assistant", user) && <ModuleBoundary label="Owner approval preview"><OwnerApprovalPreview onOpen={()=>onNavigate("assistant")} /></ModuleBoundary>}
        </div>
        <section className="v79-unified-panel" aria-labelledby="commercial-journey-heading">
          <div className="v79-section-heading"><div><h2 id="commercial-journey-heading">Commercial journey</h2><p>Workflow guide · live stage totals are not yet available here.</p></div></div>
          <ol className="v79-journey">{["Lead","Project","Delivery","Invoice","Payment","Visibility"].map((stage, i) => <li key={stage}><span>{i+1}</span><strong>{stage}</strong></li>)}</ol>
        </section>
        <ModuleBoundary label="Commercial and customer overview"><CommercialSnapshot sources={summaries || {}} apps={ecosystemApps} platformOwner={user.platformOperator === true}/></ModuleBoundary>
        {user.platformOperator === true && user.ownerAgent === true && <ModuleBoundary label="Linked customer records"><CustomerRecordOverview /></ModuleBoundary>}
        <div className="v79-bottom-grid">
          <section className="v79-attention" aria-labelledby="workspace-attention">
            <div className="v79-section-heading"><div><h2 id="workspace-attention">Needs your attention</h2><p>A clearer view of what to do next.</p></div><span className="v79-count">{actions.length}</span></div>
            <div className="v79-action-list">{actions.length ? actions.map((action) => {
              const card = appCards.find((item) => item.key === action.key)!;
              const Icon = card.icon;
              const item = appFor(card.id, card.shortName);
              const launchUrl = card.key === "website" && !item ? websiteAdminUrl() : appLaunchUrl(item, card.fallback);
              const actionText = action.key === "ffpro" ? "Review cash flow" : action.key === "tiquet" ? "Review service jobs" : action.key === "pos" ? "Review purchase orders" : action.key === "marketing" ? "Open marketing" : "Review in app";
              return <div key={action.title} className="v79-action" data-product={card.key}><span className="v79-product-icon"><Icon size={20} /></span><div><h3>{action.title}</h3><p>{action.detail}</p>{launchUrl && <a href={launchUrl} target={card.key === "website" ? "_self" : "_blank"} rel="noopener noreferrer">{actionText}<ArrowUpRight size={15} /></a>}</div></div>;
            }) : <div className="v79-empty" role="status">
              {!dashboard || loadError || availableSummaryCount === 0 ? <Activity size={24} /> : <CheckCircle2 size={24} />}
              <h3>{!dashboard || loadError || availableSummaryCount === 0 ? "No verified action insights available" : "No action alerts reported by available sources"}</h3>
              <p>Only connected apps with available data contribute alerts. Check your apps for complete activity.</p>
            </div>}</div>
          </section>
          <section className="v79-availability" aria-labelledby="workspace-availability">
            <span className="v79-availability-icon"><ShieldCheck size={25} /></span><div className="v79-eyebrow">WORKSPACE VISIBILITY</div><h2 id="workspace-availability">Application data availability</h2>
            <p>{connectionCopy(visibleAppCards.length, availableSummaryCount, Boolean(dashboard), Boolean(loadError))}</p>
            {user.platformOperator && <div className="v79-source-list">{visibleAppCards.map((card) => {
              const meta = statusMeta(summaries?.[card.key]);
              return <div key={card.key}><span>{card.shortName}</span><span className="v79-status" data-status={meta.label === "No metrics" ? "unknown" : summaries?.[card.key]?.status || "unknown"}><span />{meta.label}</span></div>;
            })}</div>}
          </section>
        </div>
        {user.platformOperator === true && canAccessHubView("assistant",user) && <section className="v79-unified-panel" aria-labelledby="unified-skills-heading"><div className="v79-section-heading"><div><h2 id="unified-skills-heading">Skills &amp; automation</h2><p>Manage owner actions, audit and approvals in AI Workforce. This shortcut does not grant additional permissions.</p></div><div><button className="v79-text-button" type="button" onClick={() => onNavigate("security")}>Settings · Skills <ArrowUpRight size={16}/></button><button className="v79-text-button" type="button" onClick={() => onNavigate("assistant")}>Open AI Workforce <ArrowUpRight size={16}/></button></div></div></section>}
        <section className="v79-apps" aria-labelledby="workspace-apps">
          <div className="v79-section-heading">
            <div><div className="v79-eyebrow">SOURCE DATA</div><h2 id="workspace-apps">Application details</h2><p>Live change notifications with a 5-second reconciliation check while visible. Source timestamps show when each app reported.</p></div>
            {canAccessHubView("connections", user) && <button onClick={() => onNavigate("connections")} className="v79-text-button">Manage apps <ArrowUpRight size={17} /></button>}
          </div>
          <div className="v79-app-grid">
            {visibleAppCards.map(card=><ModuleBoundary key={card.key} label={card.shortName}>
              <ProductCard card={card} ecosystemApps={ecosystemApps} summaryValue={summaries?.[card.key]} rawSummary={dashboard?.apps[card.key]}/>
            </ModuleBoundary>)}
          </div>
          {visibleAppCards.length === 0 && <div className="v79-empty"><Activity size={24} /><h3>No enabled applications</h3><p>Application details will appear here when access is enabled.</p></div>}
        </section>

        <footer className="v79-footer"><strong>Vision79 <span>From Vision to Value.</span></strong><span>Private data stays in each product. Your Hub brings the signals together.</span></footer>
      </div>
    </div>
  );
}
