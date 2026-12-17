import test from "node:test";
import assert from "node:assert/strict";
import { register } from "tsx/esm/api";
register();
const { isMarketingHubLaunchUrl, marketingLaunchHistoryState, marketingLaunchUrlFromHistoryState, clearMarketingLaunchHistoryState } = await import("../src/lib/appLaunch.ts");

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

test("Marketing browser Forward reissues a fresh Hub launch without retaining a one-use ticket", () => {
  const origin = "https://hub.v79sl.com";
  const initial = marketingLaunchHistoryState({ existing: "preserved" });
  assert.deepEqual(initial, { existing: "preserved", v79EmbeddedApp: "marketing" });
  const restored = marketingLaunchUrlFromHistoryState(initial, origin);
  assert.equal(restored, "https://hub.v79sl.com/api/apps/marketing/launch");
  assert.equal(new URL(restored).search, "");
  assert.equal(new URL(restored).hash, "");
  assert.equal(marketingLaunchUrlFromHistoryState({ v79EmbeddedApp: "other" }, origin), null);
  assert.equal(marketingLaunchUrlFromHistoryState({ v79EmbeddedApp: "marketing", ticket: "secret" }, "not a url"), null);
});

test("leaving Marketing removes only the embed marker from Hub history state", () => {
  assert.deepEqual(
    clearMarketingLaunchHistoryState({ existing: "preserved", v79EmbeddedApp: "marketing" }),
    { existing: "preserved" },
  );
});
