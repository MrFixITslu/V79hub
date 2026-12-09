import { organizationCanAccessApp } from "./organization-access.mjs";

export class MarketingRenameAccessError extends Error {
  constructor(message, code = "denied") {
    super(message);
    this.name = "MarketingRenameAccessError";
    this.code = code;
  }
}

export function validateMarketingRenameAuthorization(
  state,
  {
    organizationId,
    hubOwnerUserId,
    marketingBusinessId,
    marketingUserId,
    expectedName,
  },
  { checkExpectedName = true, ownerOrganizationId = "", now = Date.now() } = {},
) {
  const deny = message => {
    throw new MarketingRenameAccessError(message);
  };

  const organization = (state.organizations || []).find(
    item => item.id === organizationId && item.status === "active",
  );
  if (!organization) deny("Organisation is not active.");

  if (!organizationCanAccessApp(state, organizationId, "app-marketing", ownerOrganizationId, now)) {
    deny("Marketing subscription or entitlement is not active.");
  }

  const mapping = (state.appTenantMappings || []).find(
    item =>
      item.organizationId === organizationId &&
      item.appId === "app-marketing" &&
      item.status === "active",
  );
  if (
    !mapping ||
    !mapping.externalTenantId ||
    !mapping.externalOwnerId ||
    mapping.externalTenantId !== marketingBusinessId ||
    mapping.externalOwnerId !== marketingUserId
  ) {
    deny("Marketing tenant identity mismatch.");
  }

  const owners = (state.memberships || []).filter(
    item =>
      item.organizationId === organizationId &&
      item.status === "active" &&
      item.role === "owner",
  );
  if (owners.length !== 1 || owners[0].userId !== hubOwnerUserId) {
    deny("Organisation owner identity mismatch.");
  }

  const owner = (state.users || []).find(
    item => item.id === hubOwnerUserId,
  );
  if (!owner) deny("Organisation owner record is missing.");

  if (checkExpectedName && organization.name !== expectedName) {
    throw new MarketingRenameAccessError(
      "Organisation name changed since this request was created.",
      "conflict",
    );
  }

  return { organization, owner };
}


// Resolve only the sole active owner of the requested workspace using the
// same scoped identity function used by Hub launch and provisioning.
export function resolveMarketingScopedOwner(state, organizationId, scopedOwnerUserId, scopeUser) {
  const owners = (state.memberships || []).filter(item =>
    item.organizationId === organizationId && item.status === "active" && item.role === "owner");
  if (owners.length !== 1 || !state.users?.some(user => user.id === owners[0].userId) ||
      scopeUser(owners[0].userId, organizationId) !== scopedOwnerUserId) return null;
  return owners[0].userId;
}
