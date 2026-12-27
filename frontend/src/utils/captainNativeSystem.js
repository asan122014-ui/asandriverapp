import {Capacitor, registerPlugin} from "@capacitor/core";
import {requiresPlayUpdate} from "./captainSystemStatus.js";
const plugin=registerPlugin("CaptainSystem");
export function nativeSystemAvailable(){return Capacitor.getPlatform()==="android" && Capacitor.isPluginAvailable("CaptainSystem");}
export function isNativeCaptain(){return Capacitor.getPlatform()==="android";}
export async function checkNativeSystem(){
  if(!nativeSystemAvailable())return {required:false, trackingActive:isNativeCaptain()};
  let timer;
  // If native tracking state is uncertain, defer any full-screen interruption.
  let trackingActive=true;
  try{
    const track=await Promise.race([plugin.trackingStatus(),new Promise(resolve=>{timer=setTimeout(()=>resolve({}),1500);})]);
    if(typeof track?.trackingActive==="boolean")trackingActive=track.trackingActive;
  }catch{}finally{clearTimeout(timer);}
  try{
    const result=await Promise.race([plugin.checkStatus(), new Promise(resolve=>{timer=setTimeout(()=>resolve({}),8000);})]);
    return {required:requiresPlayUpdate(result||{}),trackingActive:typeof result?.trackingActive==="boolean"?result.trackingActive:trackingActive};
  }catch{return {required:false,trackingActive};}
  finally{clearTimeout(timer);}
}
export async function openCaptainPlay(){if(!nativeSystemAvailable())throw new Error("Play unavailable");return plugin.openPlayStore();}
export async function openCaptainSettings(){if(!nativeSystemAvailable())throw new Error("Settings unavailable");return plugin.openSettings();}
export async function checkCaptainPermissionEnvironment(){if(!nativeSystemAvailable())return null;return plugin.permissionEnvironment();}
export async function openCaptainLocationSettings(){if(!nativeSystemAvailable())throw new Error("Settings unavailable");return plugin.openLocationSettings();}
export async function openCaptainNotificationSettings(){if(!nativeSystemAvailable())throw new Error("Settings unavailable");return plugin.openNotificationSettings();}
