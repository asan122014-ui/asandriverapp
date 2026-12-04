import assert from "node:assert/strict";
import test from "node:test";
import { currentTripLocation } from "../utils/tripLocationPolicy.js";

test("only fresh locations sampled during an active ride are returned", () => {
  const now = Date.now();
  const sample = { lat: 1, lng: 2, updatedAt: new Date(now - 1000) };
  assert.equal(currentTripLocation(sample, null), null);
  assert.equal(currentTripLocation(sample, { startTime: new Date(now) }), null);
  assert.equal(currentTripLocation(sample, { startTime: new Date(now - 2000) }), sample);
  assert.equal(currentTripLocation(
    { ...sample, updatedAt: new Date(now - 61_000) },
    { startTime: new Date(now - 65_000) },
  ), null);
});

process.env.CLOUDINARY_CLOUD_NAME = "asan-fixture";
process.env.CLOUDINARY_API_KEY = "fixture-key";
process.env.CLOUDINARY_API_SECRET = "fixture-secret";
const { withDriverDocumentLinks, withTripPhotoLinks } =
  await import("../utils/sensitiveMedia.js");

test("KYC delivery URLs are signed and expire without changing the stored reference", () => {
  const licenseFront = "https://res.cloudinary.com/asan-fixture/image/authenticated/v123/asan/driver-kyc/123-fixture.jpg";
  const item = { licenseFront, profilePhoto: "public-profile.jpg" };
  const result = withDriverDocumentLinks(item);
  const signed = new URL(result.licenseFront);
  const now = Math.floor(Date.now() / 1000);
  assert.equal(signed.searchParams.get("type"), "authenticated");
  assert.equal(signed.searchParams.get("public_id"), "asan/driver-kyc/123-fixture");
  assert.ok(signed.searchParams.get("signature"));
  assert.ok(Number(signed.searchParams.get("expires_at")) > now);
  assert.ok(Number(signed.searchParams.get("expires_at")) <= now + 300);
  assert.equal(item.licenseFront, licenseFront);
  assert.equal(result.profilePhoto, item.profilePhoto);
});

test("trip photo links do not outlive the photo retention deadline", () => {
  const expiry = Math.floor(Date.now() / 1000) + 60;
  const imageUrl = "https://res.cloudinary.com/asan-fixture/image/authenticated/v123/asan/student-verification/123-fixture.png";
  const photo = { imageUrl, expiresAt: new Date(expiry * 1000) };
  const result = withTripPhotoLinks({ trips: [{ morningDrop: photo }] });
  const signed = new URL(result.trips[0].morningDrop.imageUrl);
  assert.equal(Number(signed.searchParams.get("expires_at")), expiry);
  assert.equal(withTripPhotoLinks({ afternoonPickup: {
    ...photo, expiresAt: new Date(Date.now() - 1000),
  }}).afternoonPickup.imageUrl, null);
});
