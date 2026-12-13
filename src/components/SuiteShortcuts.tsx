import { websiteAdminUrl } from "../lib/appLaunch";
import { ArrowUpRight, Bot, GraduationCap, Globe, Layers, Megaphone, ShoppingBag, Ticket, Wallet } from "lucide-react";
import type { EcosystemApp, User, ViewState } from "../types";
import { appLaunchUrl } from "../lib/appLaunch";
import { canAccessHubView } from "../lib/hubNavigation";

const products = [
  { id: "app-tiquet", name: "Tiquet", detail: "Service and support", Icon: Ticket, colour: "tiquet" },
  { id: "app-ffpro", name: "FFPRO", detail: "Finance and projects", Icon: Wallet, colour: "ffpro" },
  { id: "app-v79pos", name: "POS", detail: "Sales and inventory", Icon: ShoppingBag, colour: "pos" },
  { id: "app-marketing", name: "Marketing", detail: "Campaigns and CRM", Icon: Megaphone, colour: "marketing" },
  { id: "app-academy", name: "Academy", detail: "Learning and courses", Icon: GraduationCap, colour: "academy" },
  { id: "app-website", name: "Website Admin", detail: "CRM and website management", Icon: Globe, colour: "website" },
] as const;

/** Only server-returned, assigned applications can produce shortcuts. Keep existing signed-launch policy. */
export function SuiteShortcuts({ apps, user, onNavigate, compact = false }: {
  apps: EcosystemApp[]; user: User; onNavigate: (view: ViewState) => void; compact?: boolean;
}) {
  const owner = user.platformOperator === true;
  const canWorkforce = owner && canAccessHubView("assistant", user);
  const items = products.flatMap(product => {
    if (product.id === "app-website" && !owner) return [];
    const app = apps.find(item => item.id === product.id);
    if (product.id === "app-website" && !app) {
      const url = websiteAdminUrl();
      return url ? [{ ...product, url, access: undefined }] : [];
    }
    if (!app) return [];
    return [{ ...product, url: appLaunchUrl(app), access: app.accessMessage }];
  });
  const cls = compact ? "v79-suite-link" : "v79-suite-tile";
  return <div className={compact ? "v79-suite-nav" : "v79-suite-grid"} aria-label="Your available applications">
    <button type="button" className={cls} data-product="hub" onClick={() => onNavigate("overview")}>
      <span className="v79-suite-icon"><Layers size={18}/></span><span><strong>Hub</strong>{!compact && <small>Workspace and operations</small>}</span>
    </button>
    {items.map(({id,name,detail,Icon,colour,url,access}) => {
      const content = <><span className="v79-suite-icon"><Icon size={18}/></span><span><strong>{name}</strong>{!compact && <small>{url ? detail : access || "Not ready to launch"}</small>}{id === "app-website" && <small className="v79-owner-label">Owner only</small>}</span>{!compact && url && <ArrowUpRight size={14} className="v79-suite-arrow" aria-hidden="true"/>}</>;
      return url ? <a key={id} className={cls} data-product={colour} href={url} target={id === "app-website" ? "_self" : "_blank"} rel="noopener noreferrer">{content}</a> : <div key={id} className={cls} data-product={colour} aria-disabled="true">{content}</div>;
    })}
    {canWorkforce && <button type="button" className={cls} data-product="workforce" onClick={() => onNavigate("assistant")}>
      <span className="v79-suite-icon"><Bot size={18}/></span><span><strong>AI Workforce</strong>{!compact && <small>Skills and approvals</small>}<small className="v79-owner-label">Owner only</small></span>
    </button>}
  </div>;
}
