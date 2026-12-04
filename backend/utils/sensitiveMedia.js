import { cloudinary } from "../config/cloudinary.js";

const KYC_FIELDS = ["licenseFront", "licenseBack", "rcFront", "rcBack",
  "insurance", "idFront", "idBack"];

function authenticatedAsset(url) {
  if (typeof url !== "string") return null;
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").slice(1).map(decodeURIComponent);
    if (parsed.origin !== "https://res.cloudinary.com" ||
        parts[0] !== process.env.CLOUDINARY_CLOUD_NAME ||
        parts[1] !== "image" || parts[2] !== "authenticated") return null;

    const assetParts = parts.slice(3);
    if (/^v\d+$/.test(assetParts[0] ?? "")) assetParts.shift();
    const match = /^(asan\/(?:driver-kyc|student-verification)\/[a-z0-9-]+)\.(jpe?g|png|webp)$/i
      .exec(assetParts.join("/"));
    return match ? { id: match[1], format: match[2] } : null;
  } catch {
    return null;
  }
}

// Call only after a controller has authorized access to the parent record.
function deliveryUrl(url, recordExpiry) {
  const now = Math.floor(Date.now() / 1000);
  const recordLimit = recordExpiry == null ? Infinity :
    Math.floor(new Date(recordExpiry).getTime() / 1000);
  const expiresAt = Math.min(now + 5 * 60, recordLimit);
  if (!(expiresAt > now)) return null;
  const asset = authenticatedAsset(url);
  if (!asset) {
    // Existing public URLs require a separate asset migration.
    return url;
  }
  return cloudinary.utils.private_download_url(asset.id, asset.format, {
    resource_type: "image",
    type: "authenticated",
    expires_at: expiresAt,
  });
}

export function withDriverDocumentLinks(driver) {
  const data = driver?.toJSON ? driver.toJSON() : { ...driver };
  for (const field of KYC_FIELDS) {
    if (data[field]) data[field] = deliveryUrl(data[field]);
  }
  return data;
}

export function withTripPhotoLinks(value) {
  if (Array.isArray(value)) return value.map(withTripPhotoLinks);
  if (!value || typeof value !== "object") return value;

  const data = value.toJSON ? value.toJSON() : { ...value };
  if (Array.isArray(data.trips)) data.trips = data.trips.map(withTripPhotoLinks);
  for (const key of ["morningDrop", "afternoonPickup"]) {
    const photo = data[key];
    if (!photo?.imageUrl) continue;
    data[key] = { ...photo, imageUrl: deliveryUrl(photo.imageUrl, photo.expiresAt) };
  }
  return data;
}

export async function deleteVerificationPhoto(publicId, url) {
  const type = authenticatedAsset(url) ? "authenticated" : "upload";
  const result = await cloudinary.uploader.destroy(publicId, { type, invalidate: true });
  if (!["ok", "not found"].includes(result?.result)) {
    throw new Error("Cloudinary did not confirm photo deletion");
  }
}
