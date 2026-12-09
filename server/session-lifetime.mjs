export const HUB_IDLE_MS = 60 * 60 * 1000;
export const HUB_MAX_SESSION_MS = 24 * 60 * 60 * 1000;

export function newHubSessionLifetime(now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error("Invalid session clock");
  return { createdAt: now, lastActivityAt: now, absoluteExpiresAt: now + HUB_MAX_SESSION_MS, expiresAt: now + HUB_IDLE_MS };
}

// Missing legacy timestamps cannot establish a trustworthy absolute limit.
// A fresh sign-in is required, not a new MFA enrolment.
export function validHubSessionLifetime(session, now = Date.now()) {
  if (!session || !Number.isSafeInteger(now)) return false;
  const {createdAt,lastActivityAt,absoluteExpiresAt,expiresAt}=session;
  return [createdAt,lastActivityAt,absoluteExpiresAt,expiresAt].every(Number.isSafeInteger) &&
    createdAt >= 0 && createdAt <= lastActivityAt && lastActivityAt <= now &&
    absoluteExpiresAt === createdAt + HUB_MAX_SESSION_MS &&
    expiresAt === Math.min(lastActivityAt + HUB_IDLE_MS, absoluteExpiresAt) &&
    expiresAt > now;
}
export function touchHubSessionLifetime(session, now = Date.now()) {
  if (!validHubSessionLifetime(session,now)) return null;
  return {lastActivityAt:now,expiresAt:Math.min(now+HUB_IDLE_MS,session.absoluteExpiresAt)};
}
