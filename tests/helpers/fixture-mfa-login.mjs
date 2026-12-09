// Synthetic loopback test fixture only. Never use with a deployed service.
import assert from 'node:assert/strict';
import {totpCode} from '../../server/security-contract.mjs';
export function fixtureLogin(origin) {
  const base=new URL(origin);
  assert.ok(base.protocol==='http:' && ['127.0.0.1','localhost','[::1]'].includes(base.hostname), 'Fixture login must use loopback');
  const enrolled=new Map();
  return async options=>{
    const identity=JSON.parse(options.body).username;
    const login=await fetch(new URL('/api/auth/login',base),{...options,redirect:'manual'});
    if(login.status!==202)return login;
    const challenge=await login.json();
    assert.equal(challenge.mfaRequired,true);
    assert.equal(login.headers.get('set-cookie'),null);
    if(challenge.setupRequired){assert.match(challenge.secret,/^[A-Z2-7]+$/);enrolled.set(identity,challenge.secret);}
    const secret=enrolled.get(identity);
    assert.ok(secret,'Synthetic fixture must first enroll its own MFA');
    const complete=await fetch(new URL('/api/auth/mfa/complete-login',base),{method:'POST',redirect:'manual',headers:{'content-type':'application/json'},body:JSON.stringify({challengeId:challenge.challengeId,code:totpCode(secret,challenge.serverTime)})});
    assert.equal(complete.status,200,'Synthetic MFA completion failed');
    return complete;
  };
}
