import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HUB_IDLE_MS,HUB_MAX_SESSION_MS,newHubSessionLifetime,validHubSessionLifetime,touchHubSessionLifetime} from '../server/session-lifetime.mjs';
const now=1700000000000;
test('new session has exactly one hour idle and 24 hours absolute',()=>{
 const s=newHubSessionLifetime(now);
 assert.equal(s.expiresAt,now+HUB_IDLE_MS);assert.equal(s.absoluteExpiresAt,now+HUB_MAX_SESSION_MS);
 assert.equal(validHubSessionLifetime(s,now+HUB_IDLE_MS-1),true);
 assert.equal(validHubSessionLifetime(s,now+HUB_IDLE_MS),false);
 assert.equal(touchHubSessionLifetime(s,now+HUB_IDLE_MS),null);
});
test('activity extends idle but never absolute, including after persistence roundtrip',()=>{
 let s=newHubSessionLifetime(now);
 for(let t=now+HUB_IDLE_MS/2;t<now+HUB_MAX_SESSION_MS;t+=HUB_IDLE_MS/2){
  s={...s,...touchHubSessionLifetime(s,t)};
  assert.equal(validHubSessionLifetime(JSON.parse(JSON.stringify(s)),t),true);
  assert.equal(s.absoluteExpiresAt,now+HUB_MAX_SESSION_MS);
 }
 assert.equal(s.expiresAt,now+HUB_MAX_SESSION_MS);
 assert.equal(touchHubSessionLifetime(s,s.absoluteExpiresAt),null);
});
test('legacy or corrupt lifetime is never silently extended',()=>{
 const s=newHubSessionLifetime(now);
 for(const x of [{expiresAt:s.expiresAt},{...s,createdAt:undefined},{...s,lastActivityAt:now+1},{...s,expiresAt:s.expiresAt+1},{...s,absoluteExpiresAt:s.absoluteExpiresAt+1}])
  assert.equal(validHubSessionLifetime(x,now),false);
});
test('passive requests do not renew; explicit browser activity persists and rolls back on failure',()=>{
 const server=readFileSync(new URL('../server.ts',import.meta.url),'utf8');
 const auth=server.slice(server.indexOf('function requireAuth('),server.indexOf('function isPlatformOperatorIdentity('));
 assert.doesNotMatch(auth,/session\.expiresAt\s*=|touchHubSessionLifetime/);
 const route=server.slice(server.indexOf('app.post("/api/auth/activity"'),server.indexOf('app.post("/api/auth/logout"'));
 assert.match(route,/sameOriginMutation\(req\)/);assert.match(route,/req.headers.authorization/);
 assert.match(route,/touchHubSessionLifetime/);assert.match(route,/persistSessions\(\)/);assert.match(route,/Object.assign\(session,prior\)/);
 assert.match(server,/validHubSessionLifetime\(row\)/);
 const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 assert.match(app,/e.isTrusted/);assert.match(app,/void check\(true\)/);assert.match(app,/void check\(\); \},30_000\)/);
});
test('MFA step-up preserves lifetime bounds and uses remaining absolute cookie lifetime',()=>{
 const rotate=readFileSync(new URL('../server/owner-step-up.mjs',import.meta.url),'utf8');
 assert.match(rotate,/\{\.\.\.oldSession,mfaVerified:true,mfaVerifiedAt:at\}/);
 const source=readFileSync(new URL('../server.ts',import.meta.url),'utf8');
 assert.match(source,/old.absoluteExpiresAt-at/);
});
