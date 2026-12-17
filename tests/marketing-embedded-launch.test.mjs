import test from "node:test";
import assert from "node:assert/strict";
import { register } from "tsx/esm/api";
register();
const { isMarketingHubLaunchUrl } = await import("../src/lib/appLaunch.ts");

test("only the same-origin signed Marketing launch endpoint is embedded", () => {
  const origin = "https://hub.v79sl.com";
  assert.equal(isMarketingHubLaunchUrl("/api/apps/marketing/launch?ticket=opaque", origin), true);
  assert.equal(isMarketingHubLaunchUrl("https://hub.v79sl.com/api/apps/marketing/launch?ticket=opaque", origin), true);
  assert.equal(isMarketingHubLaunchUrl("https://marketing.v79sl.com/", origin), false);
  assert.equal(isMarketingHubLaunchUrl("https://hub.v79sl.com.evil.test/api/apps/marketing/launch", origin), false);
  assert.equal(isMarketingHubLaunchUrl("/api/apps/tiquet/launch", origin), false);
  assert.equal(isMarketingHubLaunchUrl("//evil.test/api/apps/marketing/launch", origin), false);
  assert.equal(isMarketingHubLaunchUrl("javascript:alert(1)", origin), false);
});
