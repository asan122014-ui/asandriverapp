export const IDENTITY_TYPES = Object.freeze(["Aadhaar", "Voter", "Passport"]);
export function identityUploadAllowed(type) {
  return IDENTITY_TYPES.includes(type);
}
export function nextIdentitySelection(current, next) {
  if (!identityUploadAllowed(next) || current === next) return { type: current, clearUploads: false };
  return { type: next, clearUploads: true };
}
