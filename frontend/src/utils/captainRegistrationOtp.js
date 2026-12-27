export const registrationVerificationOptions = Object.freeze({ timeout: 100000 });
const MAX_TOTAL_BYTES = 32 * 1024 * 1024;
export function registrationUploadError(files) {
  const total = Object.values(files || {}).reduce((sum, file) => sum + (file?.size || 0), 0);
  return total > MAX_TOTAL_BYTES ? "Combined signup images must be 32 MB or less. Go back and choose smaller images." : "";
}
export function registrationChallenge(response, email) {
  if (response?.success !== true || typeof response.challengeId !== "string" || !/^[a-f0-9]{48}$/.test(response.challengeId)) return null;
  return { email: email.trim().toLowerCase(), challengeId: response.challengeId };
}
export function registrationFailureMessage(error) {
  const data = error?.response?.data;
  if (!error?.response || error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "We could not confirm whether registration finished. Please try signing in with the same email before requesting another signup code.";
  if (data?.code === "OTP_INVALID") return "Incorrect or expired verification code. Enter the latest code or request a new one.";
  if (data?.code === "OTP_RATE_LIMIT") return "Too many verification attempts. Please wait and try again.";
  if (data?.code === "DRIVER_APPLICATION_EXISTS") return "An application already exists or is being processed. Try signing in with your registered email.";
  if (error.response.status === 413) return "The uploaded images are too large. Go back and choose smaller images.";
  return data?.message || "Registration could not be completed. Please try again.";
}