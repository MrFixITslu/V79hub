// Closed allowlist; no URL supplied by a browser or operator is used as a redirect.
export function websiteSsoOrigins(profile = "production") {
  if (profile === "production") return Object.freeze({
    hub: "https://hub.v79sl.com", callback: "https://v79sl.com/api/admin/hub-sso/callback",
    backchannels: Object.freeze(["https://hub.v79sl.com", "http://v79-hub:3040"])
  });
  if (profile === "staging") return Object.freeze({
    hub: "https://hub-gateway:4443", callback: "https://website-gateway:4443/api/admin/hub-sso/callback",
    backchannels: Object.freeze(["http://hub:3040"])
  });
  return null;
}
