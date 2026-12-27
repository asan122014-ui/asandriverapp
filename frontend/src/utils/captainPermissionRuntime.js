import {Capacitor} from "@capacitor/core";
import {Geolocation} from "@capacitor/geolocation";
import {Camera} from "@capacitor/camera";
import {PushNotifications} from "@capacitor/push-notifications";
import {checkCaptainPermissionEnvironment} from "./captainNativeSystem.js";
import {checkCaptainDutyReadiness} from "./captainOnboardingPermissions.js";

export const captainPermissionServices = () => ({
  platform:Capacitor.getPlatform(),geolocation:Geolocation,camera:Camera,push:PushNotifications,
  checkDevice:checkCaptainPermissionEnvironment,
  online:()=>typeof navigator==="undefined" || navigator.onLine!==false,
});
export const currentCaptainDutyReadiness = () => checkCaptainDutyReadiness(captainPermissionServices());
