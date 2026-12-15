import type { PartComponent, SaEvaluation, SaRestrictions, VehicleProfile } from "./types";

export function normalizeSaCode(value: string) {
  const normalized = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!normalized) return "";
  if (normalized.startsWith("S")) return normalized;
  return `S${normalized.replace(/^0+(?=\d)/, "")}`;
}

export function evaluateSaRestrictions(vehicle: VehicleProfile, restrictions?: SaRestrictions): SaEvaluation | undefined {
  if (!restrictions) return undefined;
  const installed = new Set(vehicle.factoryOptionCodes.map(normalizeSaCode));
  const requiresAll = (restrictions.requiresAll ?? []).map(normalizeSaCode);
  const requiresAny = (restrictions.requiresAny ?? []).map(normalizeSaCode);
  const excludes = (restrictions.excludes ?? []).map(normalizeSaCode);
  const missingAll = requiresAll.filter((code) => !installed.has(code));
  const anyMatch = requiresAny.filter((code) => installed.has(code));
  const missingAny = requiresAny.length && !anyMatch.length ? requiresAny : [];
  const excludedPresent = excludes.filter((code) => installed.has(code));
  const matched = [...requiresAll.filter((code) => installed.has(code)), ...anyMatch];
  const missing = [...missingAll, ...missingAny];
  const sheetVerified = vehicle.factoryOptionsStatus.toLowerCase().includes("verified");

  if (excludedPresent.length) {
    return { status: "Not Compatible", matched, missing, excludedPresent, reason: `Rejected by verified build sheet: excluded option ${excludedPresent.join(", ")} is installed.` };
  }
  if (missing.length) {
    return {
      status: sheetVerified ? "Not Compatible" : "VIN / Option Verification Required",
      matched,
      missing,
      excludedPresent,
      reason: sheetVerified ? `Rejected by verified build sheet: required option ${missing.join(" or ")} is not installed.` : `Factory option verification is required for ${missing.join(" or ")}.`,
    };
  }
  return {
    status: "Confirmed",
    matched,
    missing: [],
    excludedPresent: [],
    reason: matched.length ? `VIN-confirmed option match: ${matched.join(", ")}.` : "No SA-code restriction conflicts with the verified build sheet.",
  };
}

export function applySaCompatibility(vehicle: VehicleProfile, part: PartComponent): PartComponent {
  const saEvaluation = evaluateSaRestrictions(vehicle, part.saRestrictions);
  if (!saEvaluation) return part;
  const compatibility = saEvaluation.status === "Confirmed" ? part.compatibility : saEvaluation.status;
  return {
    ...part,
    compatibility,
    compatibilityReason: `${part.compatibilityReason} ${saEvaluation.reason}`,
    verification: compatibility === "Confirmed" && saEvaluation.status === "Confirmed" ? "VIN confirmed" : part.verification,
    saEvaluation,
  };
}
