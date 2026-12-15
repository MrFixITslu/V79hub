import { useState, lazy, Suspense } from "react";
import { BookOpen, ChevronDown } from "lucide-react";
import type { User } from "../types";
import { ModuleBoundary } from "./ModuleBoundary";
const WorkforceSkillManager=lazy(()=>import("./WorkforceSkillManager").then(m=>({default:m.WorkforceSkillManager})));

/** Presentation gate only. The existing registry independently checks owner identity,
 * same-origin mutations, signed integrity and fresh MFA for active assignments. */
export function canShowOwnerSkills(user: User | null): boolean {
  return user?.platformOperator === true && user.ownerAgent === true;
}

export function OwnerSkillsSettings({ user, context }: {
  user: User; context: "platform" | "business";
}) {
  const [opened, setOpened] = useState(false);
  const [expanded, setExpanded] = useState(false);
  if (!canShowOwnerSkills(user)) return null;
  const panelId = "v79-settings-skills-" + context;
  return <section className="v79-unified-panel" aria-label="Settings · Skills">
    <div className="v79-section-heading">
      <div><h2>Settings · Skills</h2><p>{context === "platform" ? "Platform Administration" : "Business Operations"} · Owner only</p></div>
      <button type="button" className="v79-secondary" aria-expanded={expanded} aria-controls={panelId}
        onClick={() => {setOpened(true);setExpanded(v=>!v);}}>
        <BookOpen size={16}/>{expanded ? "Hide Skills" : "Manage Skills"}<ChevronDown size={15}/>
      </button>
    </div>
    <p className="v79-unified-muted">Use the existing protected skill library, version history and approval controls. This does not change workspace membership or grant execution authority.</p>
    <div id={panelId} hidden={!expanded}>
      {opened && <ModuleBoundary label="Owner skill settings"><Suspense fallback={<p role="status">Loading Skills…</p>}><WorkforceSkillManager /></Suspense></ModuleBoundary>}
    </div>
  </section>;
}
