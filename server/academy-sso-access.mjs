import { activeMembership, organizationCanAccessApp } from './organization-access.mjs';
// A learner launch never confers Academy administration or course purchase rights.
export function academySessionAllowed(store, session, {ownerOrganizationId, ownerUserId, memberCanAccessApp, now=Date.now()}){
 if(!session || !session.mfaVerified || session.expiresAt<=now) return false;
 const member=activeMembership(store,session.userId,session.organizationId);
 return Boolean(member &&
   store.users.some(user=>user.id===session.userId) &&
   (session.organizationId!==ownerOrganizationId || session.userId===ownerUserId) &&
   memberCanAccessApp(member,'app-academy') &&
   organizationCanAccessApp(store,session.organizationId,'app-academy',ownerOrganizationId,now));
}
