import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  requestCaptainOnboardingPermissions, checkCaptainDutyReadiness, missingCaptainDutyPermissions,
  permissionStates, CAPTAIN_PERMISSION_REVIEW_KEY,
} from "./captainOnboardingPermissions.js";
import {permissionReviewNeeded} from "./captainSystemStatus.js";
const approved = {
  location:{location:"granted",coarseLocation:"granted"},
  camera:{camera:"granted"},
  notifications:{receive:"granted"},
  device:{locationEnabled:true,notificationsEnabled:true},
};
const read = path => readFileSync(new URL(path,import.meta.url),"utf8");

function fixture({granted=false,failLocation=false}={}){
  const calls=[];
  const fake=(name,initial,result,fail=false)=>({async checkPermissions(){calls.push([name,"check"]);if(fail)throw Error("disabled");return initial;},
    async requestPermissions(options){calls.push([name,"request",options]);return result;}});
  const state=granted?"granted":"prompt";
  return {calls,geolocation:fake("location",{location:state,coarseLocation:state},{location:"denied"},failLocation),
    camera:fake("camera",{camera:state,photos:"prompt"},{camera:"denied"}),
    push:fake("push",{receive:state},{receive:"denied"}), checkDevice:async()=>approved.device};
}
test("Get Started asks only existing Android location, camera and notification permissions in order",async()=>{
 const f=fixture();
 const result=await requestCaptainOnboardingPermissions({platform:"android",...f});
 assert.deepEqual(f.calls,[["location","check"],["location","request",{permissions:["location"]}],
   ["camera","check"],["camera","request",{permissions:["camera"]}],["push","check"],["push","request",undefined]]);
 assert.equal(result.notificationChecked,true);
 assert.equal(permissionReviewNeeded(result),true);
});
test("Already granted runtime permissions and enabled device state are not prompted again",async()=>{
 const f=fixture({granted:true});
 const result=await requestCaptainOnboardingPermissions({platform:"android",...f});
 assert.deepEqual(f.calls.map(x=>x[1]),["check","check","check"]);
 assert.equal(permissionReviewNeeded(result),false);
 assert.deepEqual(missingCaptainDutyPermissions(result.readiness),[]);
});
test("Location failure does not skip remaining automatic requests or turn a failed check into readiness",async()=>{
 const f=fixture({failLocation:true});
 const result=await requestCaptainOnboardingPermissions({platform:"android",...f});
 assert.equal(result.location,null);assert.equal(result.notificationChecked,true);assert.equal(f.calls.length,5);
 assert.equal(result.readiness.location,"unknown");assert.equal(permissionReviewNeeded(result),true);
});
test("Non-Android onboarding never touches native permission APIs",async()=>{
 const f=fixture();
 for(const platform of ["web","ios"]){
   assert.deepEqual(await requestCaptainOnboardingPermissions({platform,...f}),{notificationChecked:false});
 }
 assert.deepEqual(f.calls,[]);
});
test("Duty guard requires precise GPS, camera, enabled notifications and network on Android",()=>{
 assert.deepEqual(missingCaptainDutyPermissions(permissionStates({platform:"android",...approved,online:true})),[]);
 const checks=[
  [{location:{location:"denied",coarseLocation:"granted"}},"location"],
  [{location:null},"location"],[{camera:{camera:"denied"}},"camera"],
  [{notifications:{receive:"prompt"}},"notifications"],
  [{device:{...approved.device,locationEnabled:false}},"location"],
  [{device:{...approved.device,notificationsEnabled:false}},"notifications"],
  [{device:{locationEnabled:true}},"notifications"],
  [{device:{...approved.device,networkConnected:false}},"network"],[{online:false},"network"],
 ];
 for (const [override,id] of checks) {
   const state=permissionStates({platform:"android",...approved,online:true,...override});
   assert.deepEqual(missingCaptainDutyPermissions(state),[id],JSON.stringify(state));
 }
});
test("Preflight is check-only, rechecks revocation and restores readiness on every invocation",async()=>{
 const f=fixture({granted:true});
 let cameraAllowed=true,network=true,notificationsEnabled=true;
 f.camera.checkPermissions=async()=>({camera:cameraAllowed?"granted":"denied"});
 f.checkDevice=async()=>({locationEnabled:true,notificationsEnabled});
 const services={platform:"android",...f,online:()=>network};
 assert.deepEqual(missingCaptainDutyPermissions(await checkCaptainDutyReadiness(services)),[]);
 cameraAllowed=false;notificationsEnabled=false;network=false;
 assert.deepEqual(missingCaptainDutyPermissions(await checkCaptainDutyReadiness(services)),["camera","notifications","network"]);
 cameraAllowed=true;notificationsEnabled=true;network=true;
 assert.deepEqual(missingCaptainDutyPermissions(await checkCaptainDutyReadiness(services)),[]);
 assert.ok(f.calls.every(x=>x[1]==="check"));
});
test("Web uses connection status, without requesting irrelevant native permissions",async()=>{
 const f=fixture();
 assert.deepEqual(missingCaptainDutyPermissions(await checkCaptainDutyReadiness({platform:"web",...f,online:()=>true})),[]);
 assert.deepEqual(missingCaptainDutyPermissions(await checkCaptainDutyReadiness({platform:"web",...f,online:()=>false})),["network"]);
 assert.deepEqual(f.calls,[]);
});
test("Only new duty start uses the guard, before the actual server mutation and with a duplicate-start latch",()=>{
 const dashboard=read("../pages/DriverDashboard.jsx");
 const start=dashboard.slice(dashboard.indexOf("  const startTrip ="),dashboard.indexOf("     END TRIP"));
 assert.match(start,/if\(startTripBusy\.current \|\| tripStarted\) return/);
 assert.match(start,/missingCaptainDutyPermissions\(readiness\)/);
 assert.ok(start.indexOf("currentCaptainDutyReadiness()")<start.indexOf('"/trip/start"'));
 assert.match(start,/navigate\("\/permissions",\{state:\{duty:true\}\}\);\s+return;/);
 assert.match(start,/finally \{ startTripBusy\.current=false; \}/);
 assert.equal((dashboard.match(/"\/trip\/start"/g)||[]).length,1);
 const active=read("../pages/ActiveTripScreen.jsx");
 assert.doesNotMatch(active,/currentCaptainDutyReadiness|missingCaptainDutyPermissions/);
});
test("Interrupted onboarding review is recoverable; signed-in users are not redirected, and review cannot auto-start a duty",()=>{
 const app=read("../App.jsx"),review=read("../components/CaptainPermissionReview.jsx");
 assert.equal(CAPTAIN_PERMISSION_REVIEW_KEY,"asan_driver_onboarding_permission_review_pending");
 assert.match(app,/localStorage\.setItem\(CAPTAIN_PERMISSION_REVIEW_KEY, "true"\)/);
 assert.match(app,/showDriverOnboarding \|\| onboardingPermissions \|\| accessToken/);
 assert.match(app,/navigate\("\/permissions",\{replace:true,state:\{onboarding:true\}\}\)/);
 assert.match(review,/Continue to sign in/);
 assert.match(review,/Return to dashboard/);
 assert.match(review,/if\(fromDuty&&!ready\)/);
 assert.doesNotMatch(review,/axios|\/trip\/start|watchPosition|getUserMedia/);
 assert.match(app,/last!=="granted" && value==="granted"/);
 assert.match(app,/nativePermissionRevision,/);
});
