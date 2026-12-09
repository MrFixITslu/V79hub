import test from 'node:test';
import assert from 'node:assert/strict';
import {websiteSsoOrigins} from '../server/website-sso-origins.mjs';
test('staging redirects and backchannel never point at production',()=>{
 const s=websiteSsoOrigins('staging');
 assert.equal(s.hub,'https://hub-gateway:4443');
 assert.equal(s.callback,'https://website-gateway:4443/api/admin/hub-sso/callback');
 assert.deepEqual(s.backchannels,['http://hub:3040']);
 assert.ok(!JSON.stringify(s).includes('v79sl.com'));
});
test('production compatibility; unknown profiles fail closed',()=>{
 assert.equal(websiteSsoOrigins().hub,'https://hub.v79sl.com');
 assert.equal(websiteSsoOrigins('production').callback,'https://v79sl.com/api/admin/hub-sso/callback');
 for(const p of ['','staging ', 'https://example.invalid','qa',null])assert.equal(websiteSsoOrigins(p),null);
});
