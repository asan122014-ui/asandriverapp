import {missingCaptainDutyPermissions} from "./captainOnboardingPermissions.js";
const MAX_FAILED_CHECKS = 2;
export const SYSTEM_RECOVERY_KEY = "asan_captain_session_recovery";
export const HEALTH_URL = "https://asan-driverapp.onrender.com/api/health";
export const initialHealth = Object.freeze({kind: "unknown", failures: 0});

// Distinguish a verified service problem from an offline device or a failed fetch.
export function classifyHealth(previous, result) {
  if (result?.status === 503) return {kind: "unavailable", failures: MAX_FAILED_CHECKS};
  if (result?.ok === true && result.body?.success === true && result.body?.database === "connected") {
    return {kind: result.body.captainMaintenance === true ? "maintenance" : "healthy", failures: 0};
  }
  const failures = Math.min(MAX_FAILED_CHECKS, (previous?.failures || 0) + 1);
  return {kind: failures >= MAX_FAILED_CHECKS ? "unavailable" : "unknown", failures};
}
export function recoveryReason(error) {
  return error?.response?.data?.code === "SESSION_ACCOUNT_UNAVAILABLE" ? "restricted" : "session";
}
export function systemReason({online, health, updateRequired}) {
  if (online === false) return "offline";
  if (health?.kind === "unavailable") return "unavailable";
  if (health?.kind === "maintenance") return "maintenance";
  if (updateRequired === true) return "update";
  return null;
}
export function dutyProtected(path, trackingActive = false) {
  return trackingActive === true || /^\/(activetrip|trip-success)(?:\/|$)/i.test(path || "");
}
export function requiresPlayUpdate({installedByPlay, available, currentVersion, availableVersion}) {
  return installedByPlay === true && available === true && Number.isSafeInteger(currentVersion)
    && Number.isSafeInteger(availableVersion) && currentVersion > 0 && availableVersion > currentVersion;
}
export function permissionReviewNeeded(result) {
  if (result?.readiness) return missingCaptainDutyPermissions(result.readiness).length > 0;
  const location = result?.location;
  return Boolean((location && location.location !== "granted" && location.coarseLocation !== "granted")
    || (result?.camera && result.camera.camera !== "granted")
    || (result?.notifications && result.notifications.receive !== "granted"));
}
