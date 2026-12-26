// Only ask for the Captain permissions already used by the app. No tracking,
 // camera capture, token registration, or background-location request occurs here.
export async function requestCaptainOnboardingPermissions({ platform, geolocation, camera, push }) {
  if (platform !== "android") return { notificationChecked: false };
  const outcomes = {};
  const run = async (name, check, request, needsPrompt) => {
    try {
      const current = await check();
      outcomes[name] = needsPrompt(current) ? await request() : current;
    } catch {
      // A disabled system service or denied permission must not block sign-in.
      outcomes[name] = null;
    }
  };
  const pending = (value) => value === "prompt" || value === "prompt-with-rationale";
  await run("location", () => geolocation.checkPermissions(),
    () => geolocation.requestPermissions({ permissions: ["location"] }),
    (state) => state.location !== "granted" && state.coarseLocation !== "granted"
      && (pending(state.location) || pending(state.coarseLocation)));
  await run("camera", () => camera.checkPermissions(),
    () => camera.requestPermissions({ permissions: ["camera"] }),
    (state) => pending(state.camera));
  await run("notifications", () => push.checkPermissions(),
    () => push.requestPermissions(),
    (state) => pending(state.receive));
  return { ...outcomes, notificationChecked: outcomes.notifications !== null };
}
