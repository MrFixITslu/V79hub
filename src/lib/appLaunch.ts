import { EcosystemApp } from "../types";

const managedById: Record<string, string> = {
  "app-ffpro": "/api/apps/ffpro/launch",
  "app-tiquet": "/api/apps/tiquet/launch",
  "app-marketing": "/api/apps/marketing/launch",
  "app-v79pos": "/api/apps/pos/launch",
};

const managedByHost: Record<string, string> = {
  "ffpro.v79sl.com": "/api/apps/ffpro/launch",
  "tiquet.v79sl.com": "/api/apps/tiquet/launch",
  "marketing.v79sl.com": "/api/apps/marketing/launch",
  "pos.v79sl.com": "/api/apps/pos/launch",
};

export function managedLaunchPath(
  app?: Pick<EcosystemApp, "id" | "appUrl" | "ssoSupported"> | null,
  fallback = "",
): string | null {
  if (app?.id==="app-academy" && app.ssoSupported) return "/api/apps/academy/launch";
  if (app?.id && managedById[app.id]) return managedById[app.id];

  const candidate = app?.appUrl || fallback;
  if (!candidate) return null;
  try {
    return managedByHost[new URL(candidate).hostname.toLowerCase()] || null;
  } catch {
    return null;
  }
}

/** Accept only the Hub-issued Marketing launch endpoint for in-shell navigation. */
export function isMarketingHubLaunchUrl(
  value: string,
  origin = typeof window === "undefined" ? "" : window.location.origin,
): boolean {
  if (!origin) return false;
  try {
    const url = new URL(value, origin);
    return url.origin === origin && url.pathname === "/api/apps/marketing/launch";
  } catch {
    return false;
  }
}

/** Store only a non-secret history marker. Never persist the one-use launch ticket in history state. */
export function marketingLaunchHistoryState(state: unknown): Record<string, unknown> {
  const current = state && typeof state === "object" ? state as Record<string, unknown> : {};
  return { ...current, v79EmbeddedApp: "marketing" };
}

/** Re-issue a fresh Hub-authorised launch on Forward; do not reuse a one-use ticket. */
export function marketingLaunchUrlFromHistoryState(state: unknown, origin: string): string | null {
  if (!state || typeof state !== "object" || (state as Record<string, unknown>).v79EmbeddedApp !== "marketing" || !origin) return null;
  try {
    const url = new URL("/api/apps/marketing/launch", origin);
    return url.origin === origin && isMarketingHubLaunchUrl(url.toString(), origin) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Remove only our marker while preserving unrelated browser history state. */
export function clearMarketingLaunchHistoryState(state: unknown): Record<string, unknown> {
  const current = state && typeof state === "object" ? state as Record<string, unknown> : {};
  const next = { ...current };
  delete next.v79EmbeddedApp;
  return next;
}

export function appLaunchUrl(
  app?: Pick<EcosystemApp, "id" | "appUrl" | "ssoSupported" | "launchReady"> | null,
  fallback = "",
): string | null {
  if (app?.launchReady === false) return null;
  if (app?.id === "app-website") return websiteAdminUrl();
  const managed = managedLaunchPath(app, fallback);
  if (managed) return managed;
  const stagingHost = typeof window !== "undefined" &&
    window.location.hostname.toLowerCase() !== "hub.v79sl.com";
  const external = [app?.appUrl, fallback].find(candidate => {
    if (!candidate) return false;
    try {
      const url = new URL(candidate);
      if (url.protocol !== "https:" || url.username || url.password) return false;
      // A staging Hub must not silently launch a live V79 app from a fallback URL.
      if (stagingHost && (url.hostname === "v79sl.com" || url.hostname.endsWith(".v79sl.com"))) return false;
      return true;
    } catch {
      return false;
    }
  });
  return external || null;
}

export function isManagedHubApp(
  app?: Pick<EcosystemApp, "id" | "appUrl" | "ssoSupported"> | null,
  fallback = "",
): boolean {
  return Boolean(managedLaunchPath(app, fallback));
}

/** Website Admin belongs to the platform operator, independently of the customer catalogue.
 * Start on Website so its browser-bound state and verifier are created before Hub authorises.
 * Never take a callback, origin or token from a catalogue entry or query string.
 */
export function websiteAdminUrl(origin = typeof window === "undefined" ? "" : window.location.origin): string | null {
  if (origin === "https://hub-gateway:4443") return "https://website-gateway:4443/api/admin/hub-sso/start";
  if (origin === "https://hub.v79sl.com") return "https://v79sl.com/api/admin/hub-sso/start";
  return null;
}
