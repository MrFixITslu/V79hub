// The private QA gateway is a distinct deployment, never a fallback for production.
const stagingHub = "https://hub-gateway:4443";
const stagingOrigins = Object.freeze({
  ffpro: "https://ffpro-gateway:4443",
  tiquet: "https://tiquet-gateway:4443",
  marketing: "https://marketing-gateway:4443",
  academy: "https://academy-gateway:4443",
});
export function managedLaunchTarget(product, configuredUrl, hubUrl) {
  const base = new URL(configuredUrl);
  if (base.protocol !== "https:" || base.username || base.password ||
      base.search || base.hash) throw new Error("Invalid app URL");
  const hub = new URL(hubUrl || "https://hub.v79sl.com");
  if (hub.origin === stagingHub && !hub.username && !hub.password) {
    if (!Object.hasOwn(stagingOrigins, product) || base.origin !== stagingOrigins[product])
      throw new Error("App unavailable in private staging");
  } else if (!base.hostname.endsWith(".v79sl.com") || (product==="academy" && base.hostname!=="academy.v79sl.com")) {
    throw new Error("Invalid app URL");
  }
  return new URL("/api/platform/launch", base);
}
