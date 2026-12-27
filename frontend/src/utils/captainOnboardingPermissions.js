// Android only requests permissions already used by Captain. These checks never
// capture location or camera data, register an FCM token, or request background access.
export const CAPTAIN_PERMISSION_REVIEW_KEY = "asan_driver_onboarding_permission_review_pending";
export const CAPTAIN_PERMISSION_NOTICE_EVENT = "asan:captain-permissions-reviewed";
const pending = value => value === "prompt" || value === "prompt-with-rationale";
const status = value => ["granted","denied","prompt","prompt-with-rationale"].includes(value) ? value : "unknown";
const attempt = async fn => { try { return await fn(); } catch { return null; } };
// Status checks are bounded; native user-facing permission dialogs are not.
const boundedStatus = async fn => {
  let timer;
  try { return await Promise.race([attempt(fn),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000);})]); }
  finally { clearTimeout(timer); }
};

export function permissionStates({ platform, location, camera, notifications, device, online }) {
  const network = online === false || device?.networkConnected === false ? "offline" : "connected";
  if (platform !== "android") return {network};
  const locationState = device?.locationEnabled === false ? "off"
    : location?.location === "granted" ? "granted"
    : location?.coarseLocation === "granted" ? "approximate" : status(location?.location);
  const notificationState = status(notifications?.receive);
  return {
    location: locationState,
    camera: status(camera?.camera),
    notifications: notificationState === "granted"
      ? device?.notificationsEnabled === true ? "granted" : device?.notificationsEnabled === false ? "off" : "unknown"
      : notificationState,
    network,
  };
}

export function missingCaptainDutyPermissions(states) {
  if (!states || typeof states !== "object") return ["location", "camera", "notifications", "network"];
  const android = Object.hasOwn(states, "location");
  return [...(android ? ["location","camera","notifications"].filter(id => states[id] !== "granted") : []),
    ...(states.network !== "connected" ? ["network"] : [])];
}

export async function checkCaptainDutyReadiness({ platform, geolocation, camera, push, checkDevice = async () => null, online = () => true }) {
  if (platform !== "android") return permissionStates({platform,online:online()});
  const [location,photo,notifications,device] = await Promise.all([
    boundedStatus(() => geolocation.checkPermissions()), boundedStatus(() => camera.checkPermissions()),
    boundedStatus(() => push.checkPermissions()), boundedStatus(checkDevice),
  ]);
  return permissionStates({platform,location,camera:photo,notifications,device,online:online()});
}

export async function requestCaptainOnboardingPermissions({ platform, geolocation, camera, push, checkDevice=async()=>null, online=()=>true }) {
  if (platform !== "android") return { notificationChecked: false };
  const outcomes = {};
  const run = async (name, check, request, needsPrompt) => {
    outcomes[name] = await attempt(async () => {
      const current = await check();
      return needsPrompt(current) ? request() : current;
    });
  };
  // Location and camera are asked once, sequentially, only after Get Started.
  // Approximate choice is respected; the review screen explains precise GPS and
  // provides an explicit user-controlled settings/retry action instead of nagging.
  await run("location", () => geolocation.checkPermissions(),
    () => geolocation.requestPermissions({ permissions: ["location"] }),
    state => state.location !== "granted" && state.coarseLocation !== "granted"
      && pending(state.location));
  await run("camera", () => camera.checkPermissions(),
    () => camera.requestPermissions({ permissions: ["camera"] }),
    state => pending(state.camera));
  await run("notifications", () => push.checkPermissions(),
    () => push.requestPermissions(), state => pending(state.receive));
  const device = await boundedStatus(checkDevice);
  const readiness = permissionStates({platform,...outcomes,device,online:online()});
  return { ...outcomes, readiness, notificationChecked: outcomes.notifications !== null };
}
