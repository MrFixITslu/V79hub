import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { User, ViewState } from "../types";
import { canAccessHubView } from "../lib/hubNavigation";

interface CommandPaletteProps {
  user: User;
  organizationId:string;
  onViewChange: (view: ViewState) => void;
}

const destinations: Array<{ view: ViewState; label: string; keywords: string }> = [
  { view: "overview", label: "Overview", keywords: "home dashboard focus" },
  { view: "connections", label: "My Apps", keywords: "launch tiquet pos ffpro marketing academy website" },
  { view: "team", label: "Team & Access", keywords: "members invitations permissions" },
  { view: "security", label: "Security", keywords: "mfa sessions account" },
  { view: "billing", label: "Plans & Billing", keywords: "subscription invoices payment" },
  { view: "assistant", label: "Owner Assistant", keywords: "help workforce" },
  { view: "admin", label: "Platform Admin", keywords: "operator customers settings" },
  { view: "users", label: "User Management", keywords: "platform users" },
];

export function CommandPalette({ user, organizationId,onViewChange }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{type:string;id:string;label:string;reference:string;intent:string}>>([]);
  const [recordStatus,setRecordStatus]=useState("");
  const [searchBusy,setSearchBusy]=useState(false);
  const recordRequest=useRef<AbortController|null>(null);
  const products = ([
    {id:"pos",appId:"app-v79pos",name:"POS",hint:"Permitted catalogue names, SKUs or exact sale references."},
    {id:"tiquet",appId:"app-tiquet",name:"Tiquet",hint:"Permitted job titles or exact references."},
    {id:"ffpro",appId:"app-ffpro",name:"FFPRO",hint:"Shared project names or exact references. No financial amounts."},
    {id:"marketing",appId:"app-marketing",name:"Marketing",hint:"Permitted campaign names or exact references."},
    {id:"academy",appId:"app-academy",name:"Academy",hint:"Your own accessible enrolled course titles or references."}
  ] as const).filter(product=>user.appIds?.includes(product.appId));
  const [selectedProduct,setSelectedProduct]=useState<"pos"|"tiquet"|"ffpro"|"marketing"|"academy">("pos");
  const product=products.find(p=>p.id===selectedProduct)||products[0];
  const clearRecords=()=>{
    recordRequest.current?.abort();recordRequest.current=null;
    setResults([]);setRecordStatus("");setSearchBusy(false);
  };
  useEffect(()=>()=>recordRequest.current?.abort(),[]);
  async function searchRecords() {
    const term=query.trim();
    if(!product||term.length<2||term.length>100)return;
    clearRecords();
    const controller=new AbortController();recordRequest.current=controller;setSearchBusy(true);
    try {
      const response=await fetch("/api/workspace-search/"+product.id,{method:"POST",cache:"no-store",credentials:"same-origin",
        headers:{"Content-Type":"application/json","x-v79-expected-organization":organizationId,"x-v79-expected-user":user.id},signal:controller.signal,body:JSON.stringify({query:term})});
      if(!response.ok)throw Error("Search unavailable");
      const data=await response.json();
      if(!Array.isArray(data.results)||data.results.some((r:any)=>typeof r?.intent!=="string"||!/^\d{13}\.[a-f0-9]{64}$/.test(r.intent)))throw Error("Search unavailable");
      if(controller.signal.aborted||recordRequest.current!==controller)return;
      setResults(data.results);setRecordStatus(data.results.length?"":"No permitted matches returned.");
    }catch{
      if(!controller.signal.aborted&&recordRequest.current===controller)setRecordStatus("Record search unavailable. Use your authorised application workspace.");
    }finally{
      if(recordRequest.current===controller){recordRequest.current=null;setSearchBusy(false);}
    }
  }
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (wasOpenRef.current) {
      setQuery("");clearRecords();
      triggerRef.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  const allowed = destinations.filter(({ view }) => canAccessHubView(view, user));
  const term = query.trim().toLowerCase();
  const matches = allowed.filter(({ label, keywords }) =>
    !term || `${label} ${keywords}`.toLowerCase().includes(term)
  );
  const choose = (view: ViewState) => {
    if (!canAccessHubView(view, user)) return;
    onViewChange(view);
    setOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search workspace pages"
        title="Search workspace pages (Ctrl+K)"
        className="flex h-9 items-center gap-2 rounded-xl border border-[#1a3854] bg-[#091728] px-2.5 text-slate-400 hover:border-[#2b5275] hover:text-[#55c7ff]"
      >
        <Search className="h-4 w-4" />
        <span className="hidden xl:inline text-xs">Search V79 Hub or type a command</span><kbd className="hidden 2xl:inline v79-command-key">Ctrl K</kbd>
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[min(15vh,8rem)]">
          <button
            type="button"
            className="absolute inset-0 bg-[#020711]/80"
            aria-label="Close workspace search"
            onClick={() => setOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Search workspace pages"
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#234463] bg-[#091728] text-slate-200 shadow-2xl"
            onKeyDown={(event) => {
              if (event.key === "Tab") {
                const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("input, select, button:not([disabled]), a[href]"));
                const first = buttons[0];
                const last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }
            }}
          >
            <div className="flex items-center gap-3 border-b border-[#17324d] px-4">
              <Search className="h-4 w-4 text-[#55c7ff]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                maxLength={100}
                onChange={(event) => {clearRecords();setQuery(event.target.value);}}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && matches.length) choose(matches[0].view);
                }}
                placeholder="Find a workspace page..."
                aria-label="Find a workspace page"
                className="min-w-0 flex-1 bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="p-2 text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {matches.map(({ view, label }) => (
                <button key={view} type="button" onClick={() => choose(view)}
                  className="block w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-white/[0.06] focus:bg-white/[0.06] focus:outline-none">
                  {label}
                </button>
              ))}
              {!matches.length && <p role="status" className="px-3 py-4 text-sm text-slate-400">No available pages match.</p>}
              {product && <section className="border-t border-slate-700 p-3 space-y-2">
                <h3 className="text-sm font-semibold">Application records (pilot)</h3>
                <label className="block text-xs text-slate-300">Application
                  <select value={product.id} onChange={e=>{clearRecords();setSelectedProduct(e.target.value as typeof selectedProduct);}}
                    className="ml-2 rounded border border-slate-600 bg-slate-900 px-2 py-1">
                    {products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <p className="text-xs text-slate-400">{product.hint}</p>
                <button type="button" disabled={searchBusy||query.trim().length<2} onClick={()=>void searchRecords()}
                  className="rounded-lg border border-slate-600 px-3 py-2 text-sm disabled:opacity-50">{searchBusy?"Searching…":"Search "+product.name+" records"}</button>
                {recordStatus&&<p role="status" className="text-sm">{recordStatus}</p>}
                {results.map(r=><div key={r.type+":"+r.id} className="rounded-lg border border-slate-700 p-2 text-sm break-words">
                  <strong>{r.label}</strong><p className="text-xs text-slate-300">Reference: {r.reference}</p>
                  <a className="text-sky-300 underline" href={"/api/apps/"+product.id+"/launch?record="+encodeURIComponent(product.id==="pos"?r.type+":"+r.id:r.id)+"&intent="+encodeURIComponent(r.intent)} target="_blank" rel="noopener noreferrer">Open record in {product.name}</a>
                </div>)}
              </section>}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
