// Unit tests must never inherit a deployed Hub configuration.
import { existsSync } from 'node:fs';
if (process.env.NODE_ENV === 'production' || process.env.DATABASE_URL ||
    process.env.V79_HUB_MFA_KEY || process.env.V79_PLATFORM_SHARED_SECRET ||
    existsSync('.env') || existsSync('.env.local') || existsSync('.env.production')) {
  throw new Error('Hub unit tests require an isolated, non-production environment.');
}
