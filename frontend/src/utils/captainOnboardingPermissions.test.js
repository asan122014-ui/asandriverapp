import test from "node:test";
import assert from "node:assert/strict";
import { requestCaptainOnboardingPermissions } from "./captainOnboardingPermissions.js";

function fixture({ granted = false, failLocation = false } = {}) {
  const calls = [];
  const fake = (name, status, result, failure = false) => ({
    async checkPermissions() { calls.push([name, "check"]); if (failure) throw Error("disabled"); return status; },
    async requestPermissions(options) { calls.push([name, "request", options]); return result; },
  });
  const state = granted ? "granted" : "prompt";
  return { calls, geolocation: fake("location", { location: state, coarseLocation: state }, { location: "denied" }, failLocation),
    camera: fake("camera", { camera: state, photos: "prompt" }, { camera: "denied" }),
    push: fake("push", { receive: state }, { receive: "denied" }) };
}
test("Android onboarding asks existing runtime permissions in order and excludes photos", async () => {
  const f = fixture();
  const result = await requestCaptainOnboardingPermissions({ platform: "android", ...f });
  assert.deepEqual(f.calls, [
    ["location", "check"], ["location", "request", { permissions: ["location"] }],
    ["camera", "check"], ["camera", "request", { permissions: ["camera"] }],
    ["push", "check"], ["push", "request", undefined],
  ]);
  assert.equal(result.notificationChecked, true);
});
test("already granted permissions are not requested again", async () => {
  const f = fixture({ granted: true });
  await requestCaptainOnboardingPermissions({ platform: "android", ...f });
  assert.deepEqual(f.calls.map((call) => call[1]), ["check", "check", "check"]);
});
test("location failure does not skip remaining permissions or block sign-in", async () => {
  const f = fixture({ failLocation: true });
  const result = await requestCaptainOnboardingPermissions({ platform: "android", ...f });
  assert.equal(result.location, null);
  assert.equal(result.notificationChecked, true);
  assert.equal(f.calls.length, 5);
});
test("web and non-Android skip all native prompts", async () => {
  const f = fixture();
  for (const platform of ["web", "ios"]) {
    assert.deepEqual(await requestCaptainOnboardingPermissions({ platform, ...f }), { notificationChecked: false });
  }
  assert.deepEqual(f.calls, []);
});
