/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { ViewState, User, EcosystemApp } from "./types";
import { readHubView, canAccessHubView, hubViewUrl } from "./lib/hubNavigation";
import { isMarketingHubLaunchUrl, marketingLaunchHistoryState, marketingLaunchUrlFromHistoryState, clearMarketingLaunchHistoryState } from "./lib/appLaunch";
import { Sidebar } from "./components/Sidebar";
import { Login } from "./components/Login";
import { InviteAcceptance } from "./components/InviteAcceptance";
import { TeamInviteAcceptance } from "./components/TeamInviteAcceptance";

import { AppSwitcher } from "./components/AppSwitcher";
import { CommandPalette } from "./components/CommandPalette";
import { CustomerHelp } from "./components/CustomerHelp";
import { WorkspaceNotifications } from "./components/WorkspaceNotifications";
import { HubOverview } from "./components/HubOverview";
import { OwnerSkillsSettings, canShowOwnerSkills } from "./components/OwnerSkillsSettings";
import { ModuleBoundary } from "./components/ModuleBoundary";






import { CheckCircle2, AlertCircle, RotateCw, Sun, Moon, ShieldCheck, LogOut, ChevronDown } from "lucide-react";

const WorkspaceConnections = lazy(() => import("./components/WorkspaceConnections").then(m=>({default:m.WorkspaceConnections})));
const WorkspaceTeam = lazy(() => import("./components/WorkspaceTeam").then(m=>({default:m.WorkspaceTeam})));
const WorkspaceSecurity = lazy(() => import("./components/WorkspaceSecurity").then(m=>({default:m.WorkspaceSecurity})));
const WorkspaceBilling = lazy(() => import("./components/WorkspaceBilling").then(m=>({default:m.WorkspaceBilling})));
const AdminConsole = lazy(() => import("./components/AdminConsole").then(m=>({default:m.AdminConsole})));
const OwnerAssistant = lazy(() => import("./components/OwnerAssistant").then(m=>({default:m.OwnerAssistant})));
const UserManagement = lazy(() => import("./components/UserManagement").then(m=>({default:m.UserManagement})));

export default function App() {
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const searchParams = new URLSearchParams(window.location.search);
  const inviteToken = hashParams.get("invite") || searchParams.get("invite") || "";
  const teamInviteToken = hashParams.get("teamInvite") || searchParams.get("teamInvite") || "";
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [organizationName, setOrganizationName] = useState("V79 Digital");
  const [organizationId, setOrganizationId] = useState("");
  const [isVerifyingSession, setIsVerifyingSession] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [ecosystemApps, setEcosystemApps] = useState<EcosystemApp[]>([]);
  const [unifiedNavigationPilot, setUnifiedNavigationPilot] = useState(false);
  const [workspaceSwitchEnabled,setWorkspaceSwitchEnabled]=useState(false);
  const [workspaceInvalidated,setWorkspaceInvalidated]=useState(false);
  const [switchingWorkspace,setSwitchingWorkspace]=useState(false);
  const requestScope = user && organizationId ? JSON.stringify([user.id, organizationId, user.permissions, user.appIds]) : "";
  const requestScopeRef = useRef(requestScope);
  requestScopeRef.current = requestScope;
  const hubDataRequest = useRef<AbortController | null>(null);
  const [currentView, setCurrentViewState] = useState<ViewState>(() => readHubView(window.location.search));
  const [embeddedMarketingUrl, setEmbeddedMarketingUrl] = useState<string | null>(null);

  // Browser reload and Back/Forward must restore the intended page without
  // storing authorization or private session data outside the server cookie.
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      // Re-issue a fresh server-authorised launch on Forward; never retain a one-use ticket.
      setEmbeddedMarketingUrl(marketingLaunchUrlFromHistoryState(event.state, window.location.origin));
      setCurrentViewState(readHubView(window.location.search));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useEffect(() => {
    const openMarketingInsideHub = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!target || !isMarketingHubLaunchUrl(target.href, window.location.origin)) return;
      event.preventDefault();
      event.stopPropagation();
      window.history.pushState(marketingLaunchHistoryState(window.history.state), "", window.location.href);
      setEmbeddedMarketingUrl(target.href);
    };
    document.addEventListener("click", openMarketingInsideHub, true);
    return () => document.removeEventListener("click", openMarketingInsideHub, true);
  }, []);

  const setCurrentView = (view: ViewState) => {
    if (!canAccessHubView(view, user)) return;
    setEmbeddedMarketingUrl(null);
    setCurrentViewState(view);
    const url = hubViewUrl(window.location.href, view);
    window.history.pushState(clearMarketingLaunchHistoryState(window.history.state), "", url);
  };

  useEffect(() => {
    if (!user || isVerifyingSession || canAccessHubView(currentView, user)) return;
    setEmbeddedMarketingUrl(null);
    setCurrentViewState("overview");
    window.history.replaceState(clearMarketingLaunchHistoryState(window.history.state), "", hubViewUrl(window.location.href, "overview"));
  }, [currentView, user, isVerifyingSession]);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try { return localStorage.getItem("v79-hub-theme") === "dark" ? "dark" : "light"; }
    catch { return "light"; }
  });
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") !== "launch_denied") return;
    const names: Record<string, string> = { ffpro: "FFPRO", tiquet: "Tiquet", marketing: "Marketing" };
    const name = names[params.get("return") || ""] || "The app";
    setToast({ message: `${name} could not complete sign-in. Check its launch configuration and account link.`, type: "error" });
    setTimeout(() => setToast(null), 8000);
    params.delete("error");
    params.delete("return");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, []);

  useEffect(() => {
    try { localStorage.setItem("v79-hub-theme", theme); } catch {}
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    if(workspaceInvalidated)return;
    if (inviteToken || teamInviteToken) {
      setIsVerifyingSession(false);
      return;
    }
    const controller = new AbortController();
    const verifySession = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (res.ok) {
          const data = await res.json();
          if (controller.signal.aborted) return;
          setUnifiedNavigationPilot(data.features?.unifiedNavigationPilot === true);
          setWorkspaceSwitchEnabled(data.features?.workspaceSwitch===true);
          setUser(data.user);
          setOrganizationName(data.organization?.name || "V79 Digital");
          setOrganizationId(typeof data.organization?.id === "string" ? data.organization.id : "");
        } else {
          setAuthToken(null);
          setUser(null);
          setUnifiedNavigationPilot(false); setUsers([]); setEcosystemApps([]);
          setOrganizationName("V79 Digital"); setOrganizationId("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setUser(null); setOrganizationId(""); setUnifiedNavigationPilot(false);
          setUsers([]); setEcosystemApps([]);
          console.error("Session verification failed:", err);
        }
      } finally {
        if (!controller.signal.aborted) setIsVerifyingSession(false);
      }
    };
    verifySession();
    return () => controller.abort();
  }, [authToken, inviteToken, teamInviteToken,workspaceInvalidated]);

  const fetchHubData = useCallback(async () => {
    if (!requestScope || requestScope !== requestScopeRef.current) return;
    hubDataRequest.current?.abort();
    const controller = new AbortController();
    hubDataRequest.current = controller;
    const current = () => !controller.signal.aborted && requestScope === requestScopeRef.current && hubDataRequest.current === controller;
    try {
      const ecoRes = await fetch("/api/ecosystem/apps", { cache: "no-store", signal: controller.signal });
      const apps = ecoRes.ok ? await ecoRes.json() : [];
      if (!current()) return;
      setEcosystemApps(apps);
      if (user?.permissions?.includes("team")) {
        const usersRes = await fetch("/api/users", { cache: "no-store", signal: controller.signal });
        const team = usersRes.ok ? await usersRes.json() : [];
        if (current()) setUsers(team);
      } else {
        setUsers([]);
      }
    } catch (err) {
      if (current()) {
        setEcosystemApps([]); setUsers([]);
        console.error("Error fetching Hub state:", err);
      }
    } finally {
      if (hubDataRequest.current === controller) hubDataRequest.current = null;
    }
  }, [requestScope, user?.permissions]);

  useEffect(() => {
    setUsers([]); setEcosystemApps([]);
    if (requestScope) void fetchHubData();
    return () => hubDataRequest.current?.abort();
  }, [requestScope, fetchHubData]);

  useEffect(() => {
    if (!user || !requestScope) return;
    let socket: WebSocket | undefined;
    let reconnectTimeout: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const connect = () => {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(`${protocol}//${window.location.host}`);
      socket.onmessage = (event) => {
        if (closed || requestScopeRef.current !== requestScope) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "USERS_UPDATED" && user.permissions?.includes("team")) setUsers(msg.payload);
          if (msg.type === "ECOSYSTEM_APPS_UPDATED") setEcosystemApps(msg.apps);
          if (msg.type === "DASHBOARD_INVALIDATED") window.dispatchEvent(new CustomEvent("v79:dashboard-invalidated", {detail: msg.product}));
        } catch (err) {
          console.error("WS parse error", err);
        }
      };
      socket.onclose = () => {
        if (!closed) reconnectTimeout = setTimeout(connect, 3000);
      };
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      socket?.close();
    };
  }, [user, requestScope]);

  // Trusted browser interaction renews idle time; status polling never does.
  // Server expiration is authoritative. Hide the workspace once the last
  // confirmed remaining lifetime elapses, even if connectivity is lost.
  useEffect(() => {
    if (!user||!organizationId||workspaceInvalidated) return;
    let stopped = false;
    let pending = false;
    let lastActivity = -Infinity;
    let expiryTimer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    const clearSession = () => {
      if (stopped) return;
      hubDataRequest.current?.abort();
      setUnifiedNavigationPilot(false);
      setUser(null); setAuthToken(null); setUsers([]); setEcosystemApps([]);
      setOrganizationName("V79 Digital"); setOrganizationId(""); setAccountMenuOpen(false);
    };
    const invalidateWorkspace=()=>{
      if(stopped)return;
      requestScopeRef.current="";
      hubDataRequest.current?.abort();
      setWorkspaceInvalidated(true);setIsVerifyingSession(false);
      setUser(null);setAuthToken(null);setUsers([]);setEcosystemApps([]);
      setOrganizationId("");setOrganizationName("V79 Digital");setAccountMenuOpen(false);
      setUnifiedNavigationPilot(false);setWorkspaceSwitchEnabled(false);
    };
    const onWorkspaceStorage=(e:StorageEvent)=>{
      if(e.key==="v79-hub-workspace-revoked")invalidateWorkspace();
    };
    window.addEventListener("storage",onWorkspaceStorage);
    const check = async (activity = false) => {
      if (stopped || pending) return;
      pending = true;
      const sent = performance.now();
      try {
        const r = await fetch(activity ? "/api/auth/activity" : "/api/auth/session-status", {
          method: activity ? "POST" : "GET", cache:"no-store", signal:controller.signal,
          headers:{"x-v79-expected-organization":organizationId,"x-v79-expected-user":user.id},
        });
        if (stopped) return;
        if(r.status===409){invalidateWorkspace();return;}
        if (r.status === 401) { clearSession(); return; }
        if (!r.ok) return;
        const {remainingMs,organizationId:actualOrg,userId:actualUser} = await r.json();
        if(stopped)return;
        if(actualOrg!==organizationId||actualUser!==user.id){invalidateWorkspace();return;}
        if (!Number.isFinite(remainingMs) || remainingMs < 0) return;
        if (expiryTimer) clearTimeout(expiryTimer);
        expiryTimer = setTimeout(clearSession, Math.max(0, remainingMs - (performance.now() - sent)));
      } catch { /* A failed request never extends the confirmed deadline. */ }
      finally { pending = false; }
    };
    const onActivity = (e: Event) => {
      if (!e.isTrusted || document.hidden || pending || performance.now() - lastActivity < 30_000) return;
      lastActivity = performance.now();
      void check(true);
    };
    const onVisibility = () => { if (!document.hidden) void check(); };
    window.addEventListener("pointerdown",onActivity);
    window.addEventListener("keydown",onActivity);
    document.addEventListener("visibilitychange",onVisibility);
    const poll = window.setInterval(() => { if (!document.hidden) void check(); },30_000);
    void check();
    return () => {
      stopped=true; controller.abort(); clearInterval(poll);
      if(expiryTimer) clearTimeout(expiryTimer);
      window.removeEventListener("pointerdown",onActivity);
      window.removeEventListener("keydown",onActivity);
      document.removeEventListener("visibilitychange",onVisibility);
      window.removeEventListener("storage",onWorkspaceStorage);
    };
  }, [user,organizationId,workspaceInvalidated]);

  const handleLoginSuccess = (authenticatedUser: User, _token: string) => {
    setIsVerifyingSession(true);
    setUnifiedNavigationPilot(false);
    setOrganizationId("");
    setUsers([]); setEcosystemApps([]);
    setAuthToken("cookie");
    setUser(authenticatedUser);
    const loginUrl=new URL(window.location.href);loginUrl.searchParams.delete("chooseWorkspace");
    window.history.replaceState(clearMarketingLaunchHistoryState(window.history.state),"",loginUrl.pathname+loginUrl.search+loginUrl.hash);
    const requested = readHubView(window.location.search);
    const authorizedView = canAccessHubView(requested, authenticatedUser) ? requested : "overview";
    setCurrentViewState(authorizedView);
    window.history.replaceState(window.history.state, "", hubViewUrl(window.location.href, authorizedView));
    showToast(`Welcome back, ${authenticatedUser.fullName || authenticatedUser.username}!`);
  };

  const handleSwitchWorkspace=async()=>{
    if(!user||!organizationId||!workspaceSwitchEnabled||switchingWorkspace)return;
    if(!window.confirm("Save your work in all apps first. Sign out this Hub session, then sign in again and choose a workspace? Any offline POS obligations remain open."))return;
    setSwitchingWorkspace(true);
    try{
      const response=await fetch("/api/auth/switch-workspace",{method:"POST",cache:"no-store",headers:{"x-v79-expected-organization":organizationId,"x-v79-expected-user":user.id}});
      const result=await response.json();
      if(!response.ok||result.revoked!==true||result.reauthenticationRequired!==true)throw Error(result.error||"Revocation not confirmed");
      requestScopeRef.current="";hubDataRequest.current?.abort();
      try{localStorage.setItem("v79-hub-workspace-revoked",crypto.randomUUID());}catch{}
      window.location.replace("/?chooseWorkspace=1");
    }catch(e){showToast(e instanceof Error?e.message:"Workspace switch unavailable","error");setSwitchingWorkspace(false);}
  };
  const handleLogout = async () => {
    try {
      if (user) await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local state even if the network request fails.
    }
    hubDataRequest.current?.abort();
    setAuthToken(null);
    setUser(null);
    setUnifiedNavigationPilot(false);
    setOrganizationName("V79 Digital"); setOrganizationId("");
    setUsers([]); setEcosystemApps([]);
    setEmbeddedMarketingUrl(null);
    setCurrentViewState("overview");
    window.history.replaceState(clearMarketingLaunchHistoryState(window.history.state), "", hubViewUrl(window.location.href, "overview"));
  };

  const handleAddUser = async (userData: any) => {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
    if (!res.ok) throw new Error((await res.json()).error || "Failed to create user");
    showToast(`User @${userData.username} created`);
    await fetchHubData();
  };

  const handleUpdateUser = async (id: string, updateData: any) => {
    const res = await fetch(`/api/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updateData),
    });
    if (!res.ok) throw new Error((await res.json()).error || "Failed to update user");
    showToast("User permissions updated");
    await fetchHubData();
  };

  const handleDeleteUser = async (id: string) => {
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error((await res.json()).error || "Failed to delete user");
    showToast("User account removed");
    await fetchHubData();
  };

  if (teamInviteToken) {
    return (
      <TeamInviteAcceptance
        token={teamInviteToken}
        onAccepted={(acceptedUser) => {
          const params = new URLSearchParams(window.location.search);
          params.delete("teamInvite");
          const query = params.toString();
          window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
          handleLoginSuccess(acceptedUser, "cookie");
        }}
        onCancel={() => window.location.assign("/")}
      />
    );
  }

  if (inviteToken) {
    return (
      <InviteAcceptance
        token={inviteToken}
        onAccepted={(acceptedUser) => {
          const params = new URLSearchParams(window.location.search);
          params.delete("invite");
          const query = params.toString();
          window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
          handleLoginSuccess(acceptedUser, "cookie");
        }}
        onCancel={() => window.location.assign("/")}
      />
    );
  }

  if (isVerifyingSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-10 h-10 border-3 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400 font-mono tracking-wider uppercase">
          Initializing V79 Secure Hub...
        </p>
      </div>
    );
  }

  if(workspaceInvalidated)return <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 gap-4">
    <h1 className="text-xl font-semibold">Workspace session changed</h1>
    <p className="text-slate-300 text-center">This tab no longer has a confirmed workspace. Reload Hub before continuing.</p>
    <button type="button" className="rounded-lg bg-blue-600 px-4 py-3" onClick={()=>window.location.replace("/")}>Reload Hub</button>
  </main>;
  if (!user) return <Login onLoginSuccess={handleLoginSuccess} />;

  const isAdmin = user.platformOperator === true;
  const canView = (view: ViewState) => canAccessHubView(view, user);

  const viewLabel: Record<string, string> = {
    overview: "Overview",
    dashboard: "Dashboard",
    connections: "My Apps",
    team: "Team",
    security: "Security",
    billing: "Plans & Billing",
    admin: "Platform Admin",
    users: "User Management",
    assistant: "Owner Assistant",
  };

  return (
    <div className={"hub-theme-" + theme + " v79-shell flex h-screen bg-slate-100 font-sans text-slate-800 antialiased overflow-hidden"}>
      <Sidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        onLogout={handleLogout}
        user={user}
        organizationName={organizationName}
        ecosystemApps={ecosystemApps}
      />
      <main className="flex-1 min-w-0 overflow-y-auto relative flex flex-col bg-[#07111f] pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0">
        <header className="v79-topbar hub-topbar h-[68px] px-4 sm:px-5 xl:px-7 border-b border-[#17324d]/80 bg-[#07111f]/95 backdrop-blur-xl flex items-center justify-between shrink-0 sticky top-0 z-30 text-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <img className="v79-mobile-official sm:hidden" src="/brand/vision79-official-company.png" alt="Vision79 Digital" />
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[#1a3854] bg-[#091728] min-w-0 max-w-[260px]">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0A86FF] to-[#0057b7] flex items-center justify-center text-[12px] font-black text-white shrink-0">V</div>
              <div className="min-w-0">
                <div className="text-[12px] uppercase tracking-[0.15em] font-bold text-slate-600">Workspace</div>
                <div className="text-[12px] font-bold text-white truncate">{organizationName}</div>
              </div>
            </div>
            {workspaceSwitchEnabled && <button type="button" disabled={switchingWorkspace} onClick={()=>void handleSwitchWorkspace()} className="v79-secondary hidden sm:inline-flex" aria-label="Switch workspace by signing in again">Switch workspace <ChevronDown size={14}/></button>}
            <div className="hidden xl:flex items-center gap-2 text-[12px]">
              <span className="text-slate-600">/</span>
              <span className="font-semibold text-slate-400">{embeddedMarketingUrl ? "Marketing" : (viewLabel[currentView] || "Workspace")}</span>
            </div>
          </div>


          <div className="flex items-center gap-2 sm:gap-3">
            {workspaceSwitchEnabled&&<button type="button" disabled={switchingWorkspace} onClick={()=>void handleSwitchWorkspace()} className="sm:hidden rounded-lg border border-slate-700 px-2 py-2 text-xs" aria-label="Switch workspace by signing in again">Switch</button>}
            {unifiedNavigationPilot && <ModuleBoundary key={requestScope+":"+"Search"} label="Search"><CommandPalette key={requestScope} user={user} organizationId={organizationId} onViewChange={setCurrentView} /></ModuleBoundary>}
            {unifiedNavigationPilot && <ModuleBoundary key={requestScope+":"+"Help"} label="Help"><CustomerHelp key={requestScope} /></ModuleBoundary>}
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="w-9 h-9 rounded-xl border border-[#1a3854] bg-[#091728] text-slate-500 hover:text-[#55c7ff] hover:border-[#2b5275] flex items-center justify-center transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                fetchHubData();
                showToast("Hub data refreshed");
              }}
              title="Refresh Hub data"
              aria-label="Refresh Hub data"
              className="w-9 h-9 rounded-xl border border-[#1a3854] bg-[#091728] text-slate-500 hover:text-[#55c7ff] hover:border-[#2b5275] flex items-center justify-center transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            {unifiedNavigationPilot && user.workspaceOwner && <ModuleBoundary key={requestScope+":"+"Notifications"} label="Notifications"><WorkspaceNotifications key={requestScope} organizationId={organizationId} userId={user.id}/></ModuleBoundary>}
            <AppSwitcher
              apps={ecosystemApps}
              onNavigateToEcosystem={() => setCurrentView("connections")}
              authToken={authToken}
            />
            <div className="relative hidden sm:block pl-2 border-l border-[#17324d]">
              <button
                type="button"
                onClick={() => setAccountMenuOpen(open => !open)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-white/[0.04] transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0A86FF] to-[#6d5dfc] flex items-center justify-center text-[12px] font-black text-white">
                  {(user.fullName || user.username || "U").trim().split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden xl:block min-w-0 max-w-[130px] text-left">
                  <div className="text-[12px] font-bold text-white truncate">{user.fullName || user.username}</div>
                  <div className="text-[12px] text-slate-600 capitalize">{user.workspaceOwner ? "Owner" : user.role}</div>
                </div>
                <ChevronDown className={"w-3.5 h-3.5 text-slate-600 transition-transform " + (accountMenuOpen ? "rotate-180" : "")} />
              </button>

              {accountMenuOpen && (
                <div role="menu" className="absolute right-0 top-12 w-56 rounded-2xl border border-[#1a3854] bg-[#091728] shadow-2xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-[#17324d] mb-1">
                    <div className="text-[12px] font-bold text-white truncate">{user.fullName || user.username}</div>
                    <div className="text-[12px] text-slate-500 truncate">{organizationName}</div>
                  </div>
                  <button
                    role="menuitem"
                    onClick={() => { setCurrentView("security"); setAccountMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.05]"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#55c7ff]" />
                    Security
                  </button>
                  {workspaceSwitchEnabled&&<button role="menuitem" type="button" disabled={switchingWorkspace}
                    onClick={()=>void handleSwitchWorkspace()} className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.05] disabled:opacity-50">
                    Switch workspace (sign in again)
                  </button>}
                  <button
                    role="menuitem"
                    onClick={() => { setAccountMenuOpen(false); void handleLogout(); }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-500/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {toast && (
          <div className="fixed top-20 right-5 z-[80] animate-in fade-in slide-in-from-top-3">
            <div
              className={`px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold flex items-center gap-2.5 backdrop-blur-md ${
                toast.type === "success"
                  ? "bg-slate-900/95 text-white border-slate-700"
                  : "bg-rose-900/95 text-rose-100 border-rose-700"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {embeddedMarketingUrl ? (
          <section className="flex flex-1 min-h-0 flex-col bg-white" aria-label="Marketing application inside Hub">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 text-slate-800">
              <div className="min-w-0">
                <p className="text-xs font-semibold">V79 Marketing</p>
                <p className="text-[11px] text-slate-500">Securely opened inside your Vision79 Hub workspace</p>
              </div>
              <button type="button" onClick={() => {
                if (window.history.state?.v79EmbeddedApp === "marketing") window.history.back();
                else setEmbeddedMarketingUrl(null);
              }} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                ← Back to Hub
              </button>
            </div>
            <iframe
              key={embeddedMarketingUrl}
              title="V79 Marketing"
              src={embeddedMarketingUrl}
              referrerPolicy="strict-origin-when-cross-origin"
              className="min-h-0 w-full flex-1 border-0 bg-white"
            />
          </section>
        ) : (
        <ModuleBoundary key={requestScope+":"+currentView} label={viewLabel[currentView]||"Workspace view"} onExit={currentView!=="overview"?()=>setCurrentView("overview"):undefined}>
        <Suspense fallback={<p role="status" className="p-4 text-sm">Loading workspace view…</p>}>
        {(currentView === "overview" || currentView === "dashboard") && (
          <HubOverview key={JSON.stringify([requestScope, user.platformOperator === true])} ecosystemApps={ecosystemApps} onNavigate={setCurrentView} user={user} organizationName={organizationName} />
        )}

        {currentView === "connections" && canView("connections") && (
          <WorkspaceConnections
            apps={ecosystemApps}
            onNavigate={setCurrentView}
            authToken={authToken}
          />
        )}

        {currentView === "team" && canView("team") && (
          <WorkspaceTeam
            users={users}
            apps={ecosystemApps}
            currentUser={user}
            onNavigate={setCurrentView}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
          />
        )}

        {currentView === "security" && canView("security") && <WorkspaceSecurity onNavigate={setCurrentView} skillsPanel={canShowOwnerSkills(user) ? <OwnerSkillsSettings user={user} context="business"/> : undefined} />}
        {currentView === "billing" && canView("billing") && <WorkspaceBilling onNavigate={setCurrentView} />}
        {currentView === "admin" && canView("admin") && <AdminConsole ecosystemApps={ecosystemApps} skillsPanel={canShowOwnerSkills(user) ? <OwnerSkillsSettings user={user} context="platform"/> : undefined} />}
        {currentView === "assistant" && canView("assistant") && <OwnerAssistant />}

        {currentView === "users" && isAdmin && (
          <UserManagement
            users={users}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            currentUserId={user.id}
          />
        )}
        </Suspense>
        </ModuleBoundary>
        )}
      </main>
    </div>
  );
}
