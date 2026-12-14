export function matchesTiquetSummaryScope(payload, organizationId) {
  return typeof organizationId === "string" && organizationId.length > 0 &&
    payload !== null && typeof payload === "object" && !Array.isArray(payload) &&
    payload.product === "tiquet" && payload.organizationId === organizationId &&
    typeof payload.subjectId === "string" && payload.subjectId.length > 0;
}
