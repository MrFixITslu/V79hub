import {validHubSessionLifetime} from './session-lifetime.mjs';

export const PRODUCT_BINDING_FLAGS = Object.freeze({
  pos:'V79_HUB_POS_SESSION_BINDING',
  tiquet:'V79_HUB_TIQUET_SESSION_BINDING',
  ffpro:'V79_HUB_FFPRO_SESSION_BINDING',
  marketing:'V79_HUB_MARKETING_SESSION_BINDING',
});
export function productBindingEnabled(product,env=process.env) {
  return Object.hasOwn(PRODUCT_BINDING_FLAGS,product) && env[PRODUCT_BINDING_FLAGS[product]]==='1';
}
export function validLineage(value) {
  return typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
}
export function productSessionActive(session,{organizationId,scopedUserId,resolveScopedUserId,entitled,now=Date.now()}) {
  if (!session || session.mfaVerified!==true || !validHubSessionLifetime(session,now) ||
      session.organizationId!==organizationId || resolveScopedUserId(session.userId,organizationId)!==scopedUserId) return false;
  return entitled()===true;
}
